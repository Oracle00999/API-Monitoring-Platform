const { Worker } = require("bullmq");

const { createRedisConnection } = require("../config/redis");
const { env } = require("../config/env");
const { logger } = require("../config/logger");
const { CHECK_QUEUE_NAME, createCheckQueue } = require("../queues/check.queue");
const { enqueueDueMonitorChecks } = require("../services/check-scheduler.service");
const { runScheduledMonitorCheck } = require("../services/check-runner.service");

const startCheckWorker = () => {
  const queue = createCheckQueue();
  let isScheduling = false;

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

  const schedulerInterval = setInterval(
    scheduleDueChecks,
    env.checkSchedulerIntervalMs
  );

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

  worker.on("error", (error) => {
    logger.error({ err: error }, "Monitor check worker error");
  });

  logger.info(
    {
      queue: CHECK_QUEUE_NAME,
      schedulerIntervalMs: env.checkSchedulerIntervalMs,
    },
    "Monitor check worker started"
  );

  scheduleDueChecks();

  return {
    close: async () => {
      clearInterval(schedulerInterval);
      await worker.close();
      await queue.close();
    },
  };
};

module.exports = { startCheckWorker };
