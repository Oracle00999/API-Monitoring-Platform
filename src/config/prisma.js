const { PrismaClient } = require("@prisma/client");
const { logger } = require("./logger");

const prisma = new PrismaClient({
  log: [
    { emit: "event", level: "error" },
    { emit: "event", level: "warn" },
  ],
});

prisma.$on("error", (event) => {
  logger.error({ target: event.target, message: event.message }, "Prisma error");
});

prisma.$on("warn", (event) => {
  logger.warn({ target: event.target, message: event.message }, "Prisma warning");
});

const checkDatabase = async () => {
  await prisma.$queryRaw`SELECT 1`;
};

const disconnectDatabase = async () => {
  await prisma.$disconnect();
};

module.exports = {
  prisma,
  checkDatabase,
  disconnectDatabase,
};
