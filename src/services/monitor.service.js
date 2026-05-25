const { prisma } = require("../config/prisma");
const { AppError } = require("../utils/app-error");
const { paginate } = require("../utils/pagination");
const { assertWorkspaceRole, findMembership } = require("./workspace.service");

const writeRoles = ["OWNER", "ADMIN", "MEMBER"];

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

const findMonitorForUser = async (userId, workspaceId, monitorId) => {
  await findMembership(userId, workspaceId);

  const monitor = await prisma.monitor.findFirst({
    where: {
      id: monitorId,
      workspaceId,
    },
    select: monitorSelect,
  });

  if (!monitor) {
    throw new AppError("Monitor not found", 404);
  }

  return monitor;
};

const createMonitor = async (userId, workspaceId, data) => {
  const membership = await findMembership(userId, workspaceId);
  assertWorkspaceRole(membership, writeRoles);

  return prisma.monitor.create({
    data: {
      workspaceId,
      ...data,
    },
    select: monitorSelect,
  });
};

const listMonitors = async (userId, workspaceId, query) => {
  await findMembership(userId, workspaceId);

  return paginate({
    page: query.page,
    limit: query.limit,
    count: () => prisma.monitor.count({ where: { workspaceId } }),
    findMany: ({ skip, take }) =>
      prisma.monitor.findMany({
        where: { workspaceId },
        select: monitorSelect,
        orderBy: {
          createdAt: "desc",
        },
        skip,
        take,
      }),
  });
};

const getMonitor = async (userId, workspaceId, monitorId) => {
  return findMonitorForUser(userId, workspaceId, monitorId);
};

const updateMonitor = async (userId, workspaceId, monitorId, data) => {
  const membership = await findMembership(userId, workspaceId);
  assertWorkspaceRole(membership, writeRoles);

  const existingMonitor = await findMonitorForUser(userId, workspaceId, monitorId);
  const nextCheckAt = existingMonitor.status === "PAUSED" ? undefined : new Date();

  return prisma.monitor.update({
    where: { id: monitorId },
    data: {
      ...data,
      ...(nextCheckAt ? { nextCheckAt } : {}),
    },
    select: monitorSelect,
  });
};

const pauseMonitor = async (userId, workspaceId, monitorId) => {
  const membership = await findMembership(userId, workspaceId);
  assertWorkspaceRole(membership, writeRoles);

  await findMonitorForUser(userId, workspaceId, monitorId);

  return prisma.monitor.update({
    where: { id: monitorId },
    data: {
      status: "PAUSED",
      nextCheckAt: null,
    },
    select: monitorSelect,
  });
};

const resumeMonitor = async (userId, workspaceId, monitorId) => {
  const membership = await findMembership(userId, workspaceId);
  assertWorkspaceRole(membership, writeRoles);

  await findMonitorForUser(userId, workspaceId, monitorId);

  return prisma.monitor.update({
    where: { id: monitorId },
    data: {
      status: "UNKNOWN",
      consecutiveFailures: 0,
      consecutiveSuccesses: 0,
      nextCheckAt: new Date(),
    },
    select: monitorSelect,
  });
};

const deleteMonitor = async (userId, workspaceId, monitorId) => {
  const membership = await findMembership(userId, workspaceId);
  assertWorkspaceRole(membership, writeRoles);

  await findMonitorForUser(userId, workspaceId, monitorId);

  await prisma.monitor.delete({
    where: { id: monitorId },
  });
};

module.exports = {
  createMonitor,
  deleteMonitor,
  getMonitor,
  listMonitors,
  pauseMonitor,
  resumeMonitor,
  updateMonitor,
};
