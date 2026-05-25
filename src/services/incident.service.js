const { prisma } = require("../config/prisma");
const { AppError } = require("../utils/app-error");
const { paginate } = require("../utils/pagination");
const { findMembership } = require("./workspace.service");

const incidentSelect = {
  id: true,
  workspaceId: true,
  monitorId: true,
  status: true,
  failureReason: true,
  startedAt: true,
  resolvedAt: true,
  durationMs: true,
  createdAt: true,
  updatedAt: true,
  monitor: {
    select: {
      id: true,
      name: true,
      url: true,
      status: true,
    },
  },
};

const openIncidentIfNeeded = async (tx, monitor, check, checkedAt) => {
  const existingIncident = await tx.incident.findFirst({
    where: {
      monitorId: monitor.id,
      status: "OPEN",
    },
    select: {
      id: true,
    },
  });

  if (existingIncident) {
    return null;
  }

  return tx.incident.create({
    data: {
      workspaceId: monitor.workspaceId,
      monitorId: monitor.id,
      failureReason: check.errorMessage,
      startedAt: checkedAt,
    },
    select: incidentSelect,
  });
};

const resolveOpenIncidentIfNeeded = async (tx, monitor, checkedAt) => {
  const existingIncident = await tx.incident.findFirst({
    where: {
      monitorId: monitor.id,
      status: "OPEN",
    },
    select: {
      id: true,
      startedAt: true,
    },
  });

  if (!existingIncident) {
    return null;
  }

  const durationMs = checkedAt.getTime() - existingIncident.startedAt.getTime();

  return tx.incident.update({
    where: {
      id: existingIncident.id,
    },
    data: {
      status: "RESOLVED",
      resolvedAt: checkedAt,
      durationMs,
    },
    select: incidentSelect,
  });
};

const syncIncidentForMonitorStatus = async (tx, monitor, updatedMonitor, check, checkedAt) => {
  if (updatedMonitor.status === "DOWN") {
    return {
      openedIncident: await openIncidentIfNeeded(tx, monitor, check, checkedAt),
      resolvedIncident: null,
    };
  }

  if (updatedMonitor.status === "UP") {
    return {
      openedIncident: null,
      resolvedIncident: await resolveOpenIncidentIfNeeded(tx, monitor, checkedAt),
    };
  }

  return {
    openedIncident: null,
    resolvedIncident: null,
  };
};

const buildIncidentWhere = (workspaceId, query, extraWhere = {}) => ({
  workspaceId,
  ...(query.status ? { status: query.status } : {}),
  ...extraWhere,
});

const listWorkspaceIncidents = async (userId, workspaceId, query) => {
  await findMembership(userId, workspaceId);

  const where = buildIncidentWhere(workspaceId, query);

  return paginate({
    page: query.page,
    limit: query.limit,
    count: () => prisma.incident.count({ where }),
    findMany: ({ skip, take }) =>
      prisma.incident.findMany({
        where,
        select: incidentSelect,
        orderBy: {
          startedAt: "desc",
        },
        skip,
        take,
      }),
  });
};

const listMonitorIncidents = async (userId, workspaceId, monitorId, query) => {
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

  const where = buildIncidentWhere(workspaceId, query, { monitorId });

  return paginate({
    page: query.page,
    limit: query.limit,
    count: () => prisma.incident.count({ where }),
    findMany: ({ skip, take }) =>
      prisma.incident.findMany({
        where,
        select: incidentSelect,
        orderBy: {
          startedAt: "desc",
        },
        skip,
        take,
      }),
  });
};

const getIncident = async (userId, workspaceId, incidentId) => {
  await findMembership(userId, workspaceId);

  const incident = await prisma.incident.findFirst({
    where: {
      id: incidentId,
      workspaceId,
    },
    select: incidentSelect,
  });

  if (!incident) {
    throw new AppError("Incident not found", 404);
  }

  return incident;
};

module.exports = {
  getIncident,
  listMonitorIncidents,
  listWorkspaceIncidents,
  syncIncidentForMonitorStatus,
};
