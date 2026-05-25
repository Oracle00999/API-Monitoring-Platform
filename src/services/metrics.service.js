const { prisma } = require("../config/prisma");
const { AppError } = require("../utils/app-error");
const { findMembership } = require("./workspace.service");

const round = (value, decimals = 2) => {
  if (value === null || value === undefined) {
    return null;
  }

  return Number(value.toFixed(decimals));
};

const getRangeStart = (days) => {
  const rangeStart = new Date();
  rangeStart.setDate(rangeStart.getDate() - days);
  return rangeStart;
};

const getMonitorForMetrics = async (userId, workspaceId, monitorId) => {
  await findMembership(userId, workspaceId);

  const monitor = await prisma.monitor.findFirst({
    where: {
      id: monitorId,
      workspaceId,
    },
    select: {
      id: true,
      workspaceId: true,
      name: true,
      url: true,
      status: true,
      lastCheckedAt: true,
      nextCheckAt: true,
    },
  });

  if (!monitor) {
    throw new AppError("Monitor not found", 404);
  }

  return monitor;
};

const calculateUptime = (successfulChecks, totalChecks) => {
  if (totalChecks === 0) {
    return null;
  }

  return round((successfulChecks / totalChecks) * 100);
};

const getMonitorMetrics = async (userId, workspaceId, monitorId, { days }) => {
  const monitor = await getMonitorForMetrics(userId, workspaceId, monitorId);
  const rangeStart = getRangeStart(days);

  const [totalChecks, successfulChecks, failedChecks, responseStats, latestCheck, openIncidents] =
    await Promise.all([
      prisma.checkResult.count({
        where: {
          monitorId,
          checkedAt: {
            gte: rangeStart,
          },
        },
      }),
      prisma.checkResult.count({
        where: {
          monitorId,
          status: "SUCCESS",
          checkedAt: {
            gte: rangeStart,
          },
        },
      }),
      prisma.checkResult.count({
        where: {
          monitorId,
          status: "FAILURE",
          checkedAt: {
            gte: rangeStart,
          },
        },
      }),
      prisma.checkResult.aggregate({
        where: {
          monitorId,
          responseTimeMs: {
            not: null,
          },
          checkedAt: {
            gte: rangeStart,
          },
        },
        _avg: {
          responseTimeMs: true,
        },
        _min: {
          responseTimeMs: true,
        },
        _max: {
          responseTimeMs: true,
        },
      }),
      prisma.checkResult.findFirst({
        where: { monitorId },
        orderBy: {
          checkedAt: "desc",
        },
        select: {
          id: true,
          status: true,
          responseStatusCode: true,
          responseTimeMs: true,
          errorMessage: true,
          checkedAt: true,
        },
      }),
      prisma.incident.count({
        where: {
          monitorId,
          status: "OPEN",
        },
      }),
    ]);

  return {
    monitor,
    range: {
      days,
      from: rangeStart,
      to: new Date(),
    },
    uptimePercentage: calculateUptime(successfulChecks, totalChecks),
    totalChecks,
    successfulChecks,
    failedChecks,
    averageResponseTimeMs: round(responseStats._avg.responseTimeMs),
    minResponseTimeMs: responseStats._min.responseTimeMs,
    maxResponseTimeMs: responseStats._max.responseTimeMs,
    latestCheck,
    openIncidents,
  };
};

const getWorkspaceMetricsSummary = async (userId, workspaceId, { days }) => {
  await findMembership(userId, workspaceId);

  const rangeStart = getRangeStart(days);

  const [
    totalMonitors,
    upMonitors,
    downMonitors,
    degradedMonitors,
    pausedMonitors,
    unknownMonitors,
    openIncidents,
    totalChecks,
    successfulChecks,
    failedChecks,
    responseStats,
  ] = await Promise.all([
    prisma.monitor.count({ where: { workspaceId } }),
    prisma.monitor.count({ where: { workspaceId, status: "UP" } }),
    prisma.monitor.count({ where: { workspaceId, status: "DOWN" } }),
    prisma.monitor.count({ where: { workspaceId, status: "DEGRADED" } }),
    prisma.monitor.count({ where: { workspaceId, status: "PAUSED" } }),
    prisma.monitor.count({ where: { workspaceId, status: "UNKNOWN" } }),
    prisma.incident.count({ where: { workspaceId, status: "OPEN" } }),
    prisma.checkResult.count({
      where: {
        monitor: {
          workspaceId,
        },
        checkedAt: {
          gte: rangeStart,
        },
      },
    }),
    prisma.checkResult.count({
      where: {
        status: "SUCCESS",
        monitor: {
          workspaceId,
        },
        checkedAt: {
          gte: rangeStart,
        },
      },
    }),
    prisma.checkResult.count({
      where: {
        status: "FAILURE",
        monitor: {
          workspaceId,
        },
        checkedAt: {
          gte: rangeStart,
        },
      },
    }),
    prisma.checkResult.aggregate({
      where: {
        monitor: {
          workspaceId,
        },
        responseTimeMs: {
          not: null,
        },
        checkedAt: {
          gte: rangeStart,
        },
      },
      _avg: {
        responseTimeMs: true,
      },
    }),
  ]);

  return {
    range: {
      days,
      from: rangeStart,
      to: new Date(),
    },
    monitors: {
      total: totalMonitors,
      up: upMonitors,
      down: downMonitors,
      degraded: degradedMonitors,
      paused: pausedMonitors,
      unknown: unknownMonitors,
    },
    incidents: {
      open: openIncidents,
    },
    checks: {
      total: totalChecks,
      successful: successfulChecks,
      failed: failedChecks,
      uptimePercentage: calculateUptime(successfulChecks, totalChecks),
      averageResponseTimeMs: round(responseStats._avg.responseTimeMs),
    },
  };
};

module.exports = {
  getMonitorMetrics,
  getWorkspaceMetricsSummary,
};
