const { Worker } = require("bullmq");

const { createRedisConnection } = require("../config/redis");
const { env } = require("../config/env");
const { logger } = require("../config/logger");
const { disconnectDatabase } = require("../config/prisma");
const { CHECK_QUEUE_NAME, createCheckQueue } = require("../queues/check.queue");
const { enqueueDueMonitorChecks } = require("../services/check-scheduler.service");
const { runScheduledMonitorCheck } = require("../services/check-runner.service");

const queue = createCheckQueue();

const worker = new Worker(
  CHECK_QUEUE_NAME,
  async (job) => {
    const result = await runScheduledMonitorCheck(job.data.monitorId);

    logger.info(
      {
        jobId: job.id,
        monitorId: job.data.monitorId,
        skipped: result.skipped,
        status: result.checkResult?.status,
      },
      "Processed monitor check job"
    );

    return result;
  },
  {
    connection: createRedisConnection(),
    concurrency: 5,
  }
);

let isScheduling = false;

const scheduleDueChecks = async () => {
  if (isScheduling) {
    return;
  }

  isScheduling = true;

  try {
    await enqueueDueMonitorChecks(queue);
  } catch (error) {
    logger.error({ err: error }, "Failed to queue due monitor checks");
  } finally {
    isScheduling = false;
  }
};

const schedulerInterval = setInterval(scheduleDueChecks, env.checkSchedulerIntervalMs);

worker.on("completed", (job) => {
  logger.info({ jobId: job.id }, "Monitor check job completed");
});

worker.on("failed", (job, error) => {
  logger.error(
    {
      jobId: job?.id,
      err: error,
    },
    "Monitor check job failed"
  );
});

const shutdown = async (signal) => {
  logger.info({ signal }, "Shutting down monitor check worker");

  clearInterval(schedulerInterval);
  await worker.close();
  await queue.close();
  await disconnectDatabase();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

logger.info(
  {
    queue: CHECK_QUEUE_NAME,
    schedulerIntervalMs: env.checkSchedulerIntervalMs,
  },
  "Monitor check worker started"
);

scheduleDueChecks();
