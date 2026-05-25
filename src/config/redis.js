const IORedis = require("ioredis");
const { env } = require("./env");

const createRedisConnection = () =>
  new IORedis(env.redisUrl, {
    maxRetriesPerRequest: null,
  });

module.exports = { createRedisConnection };
