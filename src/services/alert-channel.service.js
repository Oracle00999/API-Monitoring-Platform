const { prisma } = require("../config/prisma");
const { AppError } = require("../utils/app-error");
const { paginate } = require("../utils/pagination");
const { assertWorkspaceRole, findMembership } = require("./workspace.service");

const manageRoles = ["OWNER", "ADMIN"];

const alertChannelSelect = {
  id: true,
  workspaceId: true,
  type: true,
  name: true,
  url: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
};

const findAlertChannelForWorkspace = async (workspaceId, channelId) => {
  const channel = await prisma.alertChannel.findFirst({
    where: {
      id: channelId,
      workspaceId,
    },
    select: alertChannelSelect,
  });

  if (!channel) {
    throw new AppError("Alert channel not found", 404);
  }

  return channel;
};

const createAlertChannel = async (userId, workspaceId, data) => {
  const membership = await findMembership(userId, workspaceId);
  assertWorkspaceRole(membership, manageRoles);

  return prisma.alertChannel.create({
    data: {
      workspaceId,
      ...data,
    },
    select: alertChannelSelect,
  });
};

const listAlertChannels = async (userId, workspaceId, query) => {
  await findMembership(userId, workspaceId);

  return paginate({
    page: query.page,
    limit: query.limit,
    count: () => prisma.alertChannel.count({ where: { workspaceId } }),
    findMany: ({ skip, take }) =>
      prisma.alertChannel.findMany({
        where: { workspaceId },
        select: alertChannelSelect,
        orderBy: {
          createdAt: "desc",
        },
        skip,
        take,
      }),
  });
};

const updateAlertChannel = async (userId, workspaceId, channelId, data) => {
  const membership = await findMembership(userId, workspaceId);
  assertWorkspaceRole(membership, manageRoles);

  await findAlertChannelForWorkspace(workspaceId, channelId);

  return prisma.alertChannel.update({
    where: { id: channelId },
    data,
    select: alertChannelSelect,
  });
};

const deleteAlertChannel = async (userId, workspaceId, channelId) => {
  const membership = await findMembership(userId, workspaceId);
  assertWorkspaceRole(membership, manageRoles);

  await findAlertChannelForWorkspace(workspaceId, channelId);

  await prisma.alertChannel.delete({
    where: { id: channelId },
  });
};

module.exports = {
  alertChannelSelect,
  createAlertChannel,
  deleteAlertChannel,
  listAlertChannels,
  updateAlertChannel,
};
