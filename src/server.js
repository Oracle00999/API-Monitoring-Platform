const { app } = require("./app");
const { env } = require("./config/env");
const { logger } = require("./config/logger");
const { disconnectDatabase } = require("./config/prisma");

const server = app.listen(env.port, () => {
  logger.info(
    {
      env: env.nodeEnv,
      port: env.port,
    },
    "API monitoring backend started"
  );
});

server.on("error", (error) => {
  logger.error({ err: error }, "Failed to start API monitoring backend");
  process.exit(1);
});

const shutdown = async (signal) => {
  logger.info({ signal }, "Shutting down API monitoring backend");

  server.close(async () => {
    await disconnectDatabase();
    process.exit(0);
  });
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
