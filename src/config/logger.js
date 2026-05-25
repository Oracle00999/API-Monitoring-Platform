const pino = require("pino");
const { env } = require("./env");

const logger = pino({
  level: env.logLevel,
  base: {
    service: "api-monitoring-api",
  },
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "res.headers.set-cookie",
    ],
    censor: "[Redacted]",
  },
});

module.exports = { logger };
