const rateLimit = require("express-rate-limit");

const { env } = require("../config/env");

const buildLimiter = ({ max, message }) =>
  rateLimit({
    windowMs: env.rateLimitWindowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: {
        message,
      },
    },
  });

const apiRateLimiter = buildLimiter({
  max: env.rateLimitMax,
  message: "Too many requests, please try again later",
});

const authRateLimiter = buildLimiter({
  max: env.authRateLimitMax,
  message: "Too many authentication attempts, please try again later",
});

const manualCheckRateLimiter = buildLimiter({
  max: env.manualCheckRateLimitMax,
  message: "Too many manual check requests, please try again later",
});

module.exports = {
  apiRateLimiter,
  authRateLimiter,
  manualCheckRateLimiter,
};
