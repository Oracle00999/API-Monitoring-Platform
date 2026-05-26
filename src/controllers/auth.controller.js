const { getUserById, loginUser, registerUser } = require("../services/auth.service");
const {
  buildOAuthFailureRedirectUrl,
  buildOAuthSuccessRedirectUrl,
  completeOAuthSignIn,
  createOAuthAuthorization,
  getOAuthStateCookieName,
  getOAuthStateCookieOptions,
} = require("../services/oauth.service");
const { parseCookies } = require("../utils/cookies");

const register = async (req, res, next) => {
  try {
    const result = await registerUser(req.validated.body);

    res.status(201).json({
      message: "User registered successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const result = await loginUser(req.validated.body);

    res.status(200).json({
      message: "Login successful",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const me = async (req, res, next) => {
  try {
    const user = await getUserById(req.user.id);

    res.status(200).json({
      data: {
        user,
      },
    });
  } catch (error) {
    next(error);
  }
};

const startOAuth = (provider) => {
  return (req, res, next) => {
    try {
      const { redirectUrl, state } = createOAuthAuthorization(provider);

      res.cookie(
        getOAuthStateCookieName(provider),
        state,
        getOAuthStateCookieOptions()
      );
      res.redirect(redirectUrl);
    } catch (error) {
      next(error);
    }
  };
};

const handleOAuthCallback = (provider) => {
  return async (req, res) => {
    const cookieName = getOAuthStateCookieName(provider);
    const cookies = parseCookies(req.get("cookie"));
    const clearCookieOptions = getOAuthStateCookieOptions();

    delete clearCookieOptions.maxAge;

    res.clearCookie(cookieName, clearCookieOptions);

    try {
      if (req.query.error) {
        throw new Error(String(req.query.error));
      }

      const result = await completeOAuthSignIn({
        provider,
        code: req.query.code,
        state: req.query.state,
        expectedState: cookies[cookieName],
      });

      res.redirect(buildOAuthSuccessRedirectUrl(result));
    } catch (error) {
      res.redirect(buildOAuthFailureRedirectUrl(error.message));
    }
  };
};

module.exports = {
  github: startOAuth("github"),
  githubCallback: handleOAuthCallback("github"),
  google: startOAuth("google"),
  googleCallback: handleOAuthCallback("google"),
  register,
  login,
  me,
};
