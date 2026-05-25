const { prisma } = require("../config/prisma");
const { logger } = require("../config/logger");
const { AppError } = require("../utils/app-error");
const { paginate } = require("../utils/pagination");
const { dispatchIncidentAlerts } = require("./alert.service");
const { syncIncidentForMonitorStatus } = require("./incident.service");
const { assertWorkspaceRole, findMembership } = require("./workspace.service");

const checkResultSelect = {
  id: true,
  monitorId: true,
  status: true,
  responseStatusCode: true,
  responseTimeMs: true,
  errorMessage: true,
  checkedAt: true,
};

const checkRunRoles = ["OWNER", "ADMIN", "MEMBER"];

const monitorSelect = {
  id: true,
  workspaceId: true,
  name: true,
  url: true,
  method: true,
  expectedStatusCode: true,
  timeoutMs: true,
  intervalSeconds: true,
  failureThreshold: true,
  recoveryThreshold: true,
  consecutiveFailures: true,
  consecutiveSuccesses: true,
  status: true,
  lastCheckedAt: true,
  nextCheckAt: true,
  createdAt: true,
  updatedAt: true,
};

const getMonitorForCheck = async (userId, workspaceId, monitorId) => {
  const membership = await findMembership(userId, workspaceId);
  assertWorkspaceRole(membership, checkRunRoles);

  const monitor = await prisma.monitor.findFirst({
    where: {
      id: monitorId,
      workspaceId,
    },
  });

  if (!monitor) {
    throw new AppError("Monitor not found", 404);
  }

  if (monitor.status === "PAUSED") {
    throw new AppError("Paused monitors cannot be checked", 409);
  }

  return monitor;
};

const createTimeoutSignal = (timeoutMs) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  return {
    signal: controller.signal,
    clear: () => clearTimeout(timeout),
  };
};

const normalizeFetchError = (error) => {
  if (error.name === "AbortError") {
    return "Request timed out";
  }

  return error.message || "Request failed";
};

const getNextCheckAt = (checkedAt, intervalSeconds) => {
  return new Date(checkedAt.getTime() + intervalSeconds * 1000);
};

const getNextStatusState = (monitor, checkStatus) => {
  if (checkStatus === "SUCCESS") {
    const consecutiveSuccesses = monitor.consecutiveSuccesses + 1;

    return {
      status:
        monitor.status === "DOWN" && consecutiveSuccesses < monitor.recoveryThreshold
          ? "DOWN"
          : "UP",
      consecutiveFailures: 0,
      consecutiveSuccesses,
    };
  }

  const consecutiveFailures = monitor.consecutiveFailures + 1;

  return {
    status:
      consecutiveFailures >= monitor.failureThreshold
        ? "DOWN"
        : "DEGRADED",
    consecutiveFailures,
    consecutiveSuccesses: 0,
  };
};

const performHttpCheck = async (monitor) => {
  const startedAt = process.hrtime.bigint();
  const timeout = createTimeoutSignal(monitor.timeoutMs);

  try {
    const response = await fetch(monitor.url, {
      method: monitor.method,
      redirect: "follow",
      signal: timeout.signal,
      headers: {
        "user-agent": "api-monitoring-platform/1.0",
      },
    });

    const responseTimeMs = Number((process.hrtime.bigint() - startedAt) / 1000000n);
    const isExpectedStatus = response.status === monitor.expectedStatusCode;

    return {
      status: isExpectedStatus ? "SUCCESS" : "FAILURE",
      responseStatusCode: response.status,
      responseTimeMs,
      errorMessage: isExpectedStatus
        ? null
        : `Expected status ${monitor.expectedStatusCode}, received ${response.status}`,
    };
  } catch (error) {
    const responseTimeMs = Number((process.hrtime.bigint() - startedAt) / 1000000n);

    return {
      status: "FAILURE",
      responseStatusCode: null,
      responseTimeMs,
      errorMessage: normalizeFetchError(error),
    };
  } finally {
    timeout.clear();
  }
};

const persistCheck = async (monitor, check) => {
  const checkedAt = new Date();
  const nextStatusState = getNextStatusState(monitor, check.status);

  return prisma.$transaction(async (tx) => {
    const checkResult = await tx.checkResult.create({
      data: {
        monitorId: monitor.id,
        checkedAt,
        ...check,
      },
      select: checkResultSelect,
    });

    const updatedMonitor = await tx.monitor.update({
      where: { id: monitor.id },
      data: {
        ...nextStatusState,
        lastCheckedAt: checkedAt,
        nextCheckAt: getNextCheckAt(checkedAt, monitor.intervalSeconds),
      },
      select: monitorSelect,
    });

    const incidentSync = await syncIncidentForMonitorStatus(
      tx,
      monitor,
      updatedMonitor,
      check,
      checkedAt
    );

    return {
      checkResult,
      monitor: updatedMonitor,
      ...incidentSync,
    };
  });
};

const runCheckAndDispatchAlerts = async (monitor, check) => {
  const result = await persistCheck(monitor, check);

  try {
    const alertEvents = await dispatchIncidentAlerts(result);
    return {
      ...result,
      alertEvents,
    };
  } catch (error) {
    logger.error(
      {
        err: error,
        monitorId: monitor.id,
      },
      "Failed to dispatch incident alerts"
    );

    return {
      ...result,
      alertEvents: [],
      alertDispatchError: "Failed to dispatch incident alerts",
    };
  }
};

const runMonitorCheck = async (userId, workspaceId, monitorId) => {
  const monitor = await getMonitorForCheck(userId, workspaceId, monitorId);
  const check = await performHttpCheck(monitor);
  return runCheckAndDispatchAlerts(monitor, check);
};

const runScheduledMonitorCheck = async (monitorId) => {
  const monitor = await prisma.monitor.findUnique({
    where: { id: monitorId },
  });

  if (!monitor) {
    return {
      skipped: true,
      reason: "Monitor not found",
    };
  }

  if (monitor.status === "PAUSED") {
    return {
      skipped: true,
      reason: "Monitor is paused",
    };
  }

  const check = await performHttpCheck(monitor);
  return runCheckAndDispatchAlerts(monitor, check);
};

const listCheckResults = async (userId, workspaceId, monitorId, query) => {
  await findMembership(userId, workspaceId);

  const monitor = await prisma.monitor.findFirst({
    where: {
      id: monitorId,
      workspaceId,
    },
    select: {
      id: true,
    },
  });

  if (!monitor) {
    throw new AppError("Monitor not found", 404);
  }

  return paginate({
    page: query.page,
    limit: query.limit,
    count: () => prisma.checkResult.count({ where: { monitorId } }),
    findMany: ({ skip, take }) =>
      prisma.checkResult.findMany({
        where: {
          monitorId,
        },
        select: checkResultSelect,
        orderBy: {
          checkedAt: "desc",
        },
        skip,
        take,
      }),
  });
};

module.exports = {
  listCheckResults,
  runMonitorCheck,
  runScheduledMonitorCheck,
};
