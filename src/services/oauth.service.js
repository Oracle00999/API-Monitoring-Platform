const crypto = require("crypto");

const { env } = require("../config/env");
const { prisma } = require("../config/prisma");
const { AppError } = require("../utils/app-error");
const { signAuthToken } = require("../utils/auth-token");

const OAUTH_STATE_MAX_AGE_MS = 10 * 60 * 1000;

const providerConfig = {
  google: {
    clientId: () => env.googleClientId,
    clientSecret: () => env.googleClientSecret,
    redirectUri: () =>
      env.googleRedirectUri || `${getAppBaseUrl()}/auth/google/callback`,
    authorizationUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    scope: "openid email profile",
  },
  github: {
    clientId: () => env.githubClientId,
    clientSecret: () => env.githubClientSecret,
    redirectUri: () =>
      env.githubRedirectUri || `${getAppBaseUrl()}/auth/github/callback`,
    authorizationUrl: "https://github.com/login/oauth/authorize",
    tokenUrl: "https://github.com/login/oauth/access_token",
    scope: "read:user user:email",
  },
};

const getAppBaseUrl = () => {
  return env.appBaseUrl || `http://localhost:${env.port}`;
};

const getOAuthStateCookieName = (provider) => {
  return `pingbase.oauth.${provider}.state`;
};

const getOAuthStateCookieOptions = () => {
  return {
    httpOnly: true,
    maxAge: OAUTH_STATE_MAX_AGE_MS,
    path: "/auth",
    sameSite: "lax",
    secure: env.nodeEnv === "production",
  };
};

const getProviderConfig = (provider) => {
  const config = providerConfig[provider];

  if (!config) {
    throw new AppError("Unsupported OAuth provider", 400);
  }

  if (!config.clientId() || !config.clientSecret()) {
    throw new AppError(`${provider} OAuth is not configured`, 500);
  }

  return config;
};

const createOAuthAuthorization = (provider) => {
  const config = getProviderConfig(provider);
  const state = crypto.randomBytes(32).toString("hex");
  const searchParams = new URLSearchParams({
    client_id: config.clientId(),
    redirect_uri: config.redirectUri(),
    response_type: "code",
    scope: config.scope,
    state,
  });

  if (provider === "google") {
    searchParams.set("prompt", "select_account");
  }

  if (provider === "github") {
    searchParams.set("allow_signup", "true");
  }

  return {
    state,
    redirectUrl: `${config.authorizationUrl}?${searchParams.toString()}`,
  };
};

const exchangeCodeForToken = async (provider, code) => {
  const config = getProviderConfig(provider);
  const response = await fetch(config.tokenUrl, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      client_id: config.clientId(),
      client_secret: config.clientSecret(),
      code,
      grant_type: "authorization_code",
      redirect_uri: config.redirectUri(),
    }),
  });

  const tokenResult = await response.json();

  if (!response.ok || tokenResult.error || !tokenResult.access_token) {
    throw new AppError("Could not complete OAuth token exchange", 502);
  }

  return tokenResult.access_token;
};

const fetchGoogleProfile = async (accessToken) => {
  const response = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  const profile = await response.json();

  if (!response.ok || !profile.sub || !profile.email) {
    throw new AppError("Could not fetch Google profile", 502);
  }

  if (profile.email_verified === false) {
    throw new AppError("Google email must be verified", 401);
  }

  return {
    providerAccountId: profile.sub,
    email: profile.email.toLowerCase(),
    name: profile.name,
  };
};

const fetchGithubJson = async (url, accessToken) => {
  const response = await fetch(url, {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${accessToken}`,
      "User-Agent": "Pingbase API Monitoring",
      "X-GitHub-Api-Version": "2022-11-28",
    },
  });
  const body = await response.json();

  if (!response.ok) {
    throw new AppError("Could not fetch GitHub profile", 502);
  }

  return body;
};

const fetchGithubProfile = async (accessToken) => {
  const [profile, emails] = await Promise.all([
    fetchGithubJson("https://api.github.com/user", accessToken),
    fetchGithubJson("https://api.github.com/user/emails", accessToken),
  ]);
  const primaryEmail =
    emails.find((email) => email.primary && email.verified) ||
    emails.find((email) => email.verified);

  if (!profile.id || !primaryEmail?.email) {
    throw new AppError("GitHub account must have a verified email", 401);
  }

  return {
    providerAccountId: String(profile.id),
    email: primaryEmail.email.toLowerCase(),
    name: profile.name || profile.login,
  };
};

const fetchOAuthProfile = async (provider, accessToken) => {
  if (provider === "google") {
    return fetchGoogleProfile(accessToken);
  }

  if (provider === "github") {
    return fetchGithubProfile(accessToken);
  }

  throw new AppError("Unsupported OAuth provider", 400);
};

const createUserWithWorkspace = async (tx, profile) => {
  const user = await tx.user.create({
    data: {
      email: profile.email,
      name: profile.name,
      passwordHash: null,
    },
    select: {
      id: true,
      email: true,
      name: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  const workspace = await tx.workspace.create({
    data: {
      name: `${profile.name || profile.email}'s Workspace`,
      members: {
        create: {
          userId: user.id,
          role: "OWNER",
        },
      },
    },
    select: {
      id: true,
      name: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return {
    user,
    workspace: {
      ...workspace,
      role: "OWNER",
    },
  };
};

const findOrCreateOAuthUser = async (provider, profile) => {
  const existingOAuthAccount = await prisma.oAuthAccount.findUnique({
    where: {
      provider_providerAccountId: {
        provider,
        providerAccountId: profile.providerAccountId,
      },
    },
    select: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
          updatedAt: true,
        },
      },
    },
  });

  if (existingOAuthAccount) {
    return {
      user: existingOAuthAccount.user,
      workspace: null,
    };
  }

  return prisma.$transaction(async (tx) => {
    const existingUser = await tx.user.findUnique({
      where: { email: profile.email },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const result = existingUser
      ? { user: existingUser, workspace: null }
      : await createUserWithWorkspace(tx, profile);

    await tx.oAuthAccount.create({
      data: {
        userId: result.user.id,
        provider,
        providerAccountId: profile.providerAccountId,
        email: profile.email,
      },
    });

    return result;
  });
};

const completeOAuthSignIn = async ({ provider, code, state, expectedState }) => {
  if (!code) {
    throw new AppError("OAuth authorization code is missing", 400);
  }

  if (!state || !expectedState || state !== expectedState) {
    throw new AppError("Invalid OAuth state", 400);
  }

  const accessToken = await exchangeCodeForToken(provider, code);
  const profile = await fetchOAuthProfile(provider, accessToken);
  const { user, workspace } = await findOrCreateOAuthUser(provider, profile);

  return {
    user,
    workspace,
    token: signAuthToken(user),
    provider,
  };
};

const buildOAuthSuccessRedirectUrl = ({ token, provider }) => {
  const redirectUrl =
    env.oauthSuccessRedirectUrl || `${env.frontendUrl}/oauth/callback`;
  const url = new URL(redirectUrl);

  url.searchParams.set("token", token);
  url.searchParams.set("provider", provider);

  return url.toString();
};

const buildOAuthFailureRedirectUrl = (message) => {
  const redirectUrl = env.oauthFailureRedirectUrl || `${env.frontendUrl}/login`;
  const url = new URL(redirectUrl);

  url.searchParams.set("oauth_error", message || "oauth_failed");

  return url.toString();
};

module.exports = {
  buildOAuthFailureRedirectUrl,
  buildOAuthSuccessRedirectUrl,
  completeOAuthSignIn,
  createOAuthAuthorization,
  getOAuthStateCookieName,
  getOAuthStateCookieOptions,
};
