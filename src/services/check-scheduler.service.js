const { prisma } = require("../config/prisma");
const { env } = require("../config/env");
const { logger } = require("../config/logger");

const findDueMonitors = async () => {
  return prisma.monitor.findMany({
    where: {
      status: {
        not: "PAUSED",
      },
      nextCheckAt: {
        lte: new Date(),
      },
    },
    select: {
      id: true,
      nextCheckAt: true,
    },
    orderBy: {
      nextCheckAt: "asc",
    },
    take: env.checkSchedulerBatchSize,
  });
};

const enqueueDueMonitorChecks = async (queue) => {
  const dueMonitors = await findDueMonitors();

  if (dueMonitors.length === 0) {
    return 0;
  }

  const jobs = dueMonitors.map((monitor) => ({
    name: "run-monitor-check",
    data: {
      monitorId: monitor.id,
    },
    opts: {
      jobId: `monitor-check-${monitor.id}-${monitor.nextCheckAt.getTime()}`,
    },
  }));

  await queue.addBulk(jobs);

  logger.info({ count: jobs.length }, "Queued due monitor checks");
  return jobs.length;
};

module.exports = {
  enqueueDueMonitorChecks,
};
