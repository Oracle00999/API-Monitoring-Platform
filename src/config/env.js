require("dotenv").config({ quiet: true });

const toNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const toList = (value) => {
  if (!value) {
    return [];
  }

  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
};

const toBoolean = (value, fallback = false) => {
  if (value === undefined) {
    return fallback;
  }

  return ["1", "true", "yes", "on"].includes(String(value).toLowerCase());
};

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: toNumber(process.env.PORT, 4000),
  appBaseUrl: process.env.APP_BASE_URL || process.env.API_BASE_URL,
  databaseUrl: process.env.DATABASE_URL,
  logLevel: process.env.LOG_LEVEL || "info",
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1d",
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:5173",
  oauthSuccessRedirectUrl: process.env.OAUTH_SUCCESS_REDIRECT_URL,
  oauthFailureRedirectUrl: process.env.OAUTH_FAILURE_REDIRECT_URL,
  googleClientId: process.env.GOOGLE_CLIENT_ID,
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET,
  googleRedirectUri: process.env.GOOGLE_REDIRECT_URI,
  githubClientId: process.env.GITHUB_CLIENT_ID,
  githubClientSecret: process.env.GITHUB_CLIENT_SECRET,
  githubRedirectUri: process.env.GITHUB_REDIRECT_URI,
  redisUrl: process.env.REDIS_URL || "redis://127.0.0.1:6379",
  startWorker: toBoolean(process.env.START_WORKER),
  checkSchedulerIntervalMs: toNumber(process.env.CHECK_SCHEDULER_INTERVAL_MS, 30000),
  checkSchedulerBatchSize: toNumber(process.env.CHECK_SCHEDULER_BATCH_SIZE, 100),
  corsOrigins: toList(process.env.CORS_ORIGINS),
  rateLimitWindowMs: toNumber(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
  rateLimitMax: toNumber(process.env.RATE_LIMIT_MAX, 300),
  authRateLimitMax: toNumber(process.env.AUTH_RATE_LIMIT_MAX, 20),
  manualCheckRateLimitMax: toNumber(process.env.MANUAL_CHECK_RATE_LIMIT_MAX, 60),
};

if (env.nodeEnv === "production" && !env.jwtSecret) {
  throw new Error("JWT_SECRET is required in production");
}

module.exports = { env };
