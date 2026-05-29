const { logger } = require("../config/logger");
const { disconnectDatabase } = require("../config/prisma");
const { startCheckWorker } = require("./check-worker-runtime");

const checkWorker = startCheckWorker();

const shutdown = async (signal) => {
  logger.info({ signal }, "Shutting down monitor check worker");

  await checkWorker.close();
  await disconnectDatabase();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
