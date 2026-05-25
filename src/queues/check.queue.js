const { Queue } = require("bullmq");

const { createRedisConnection } = require("../config/redis");

const CHECK_QUEUE_NAME = "monitor-checks";

const createCheckQueue = () =>
  new Queue(CHECK_QUEUE_NAME, {
    connection: createRedisConnection(),
    defaultJobOptions: {
      attempts: 2,
      backoff: {
        type: "exponential",
        delay: 5000,
      },
      removeOnComplete: 1000,
      removeOnFail: 5000,
    },
  });

module.exports = {
  CHECK_QUEUE_NAME,
  createCheckQueue,
};
