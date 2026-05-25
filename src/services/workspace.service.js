const { prisma } = require("../config/prisma");
const { AppError } = require("../utils/app-error");
const { paginate } = require("../utils/pagination");

const workspaceSelect = {
  id: true,
  name: true,
  createdAt: true,
  updatedAt: true,
};

const memberSelect = {
  id: true,
  role: true,
  createdAt: true,
  user: {
    select: {
      id: true,
      email: true,
      name: true,
      createdAt: true,
      updatedAt: true,
    },
  },
};

const findMembership = async (userId, workspaceId) => {
  const membership = await prisma.workspaceMember.findUnique({
    where: {
      workspaceId_userId: {
        workspaceId,
        userId,
      },
    },
    include: {
      workspace: {
        select: workspaceSelect,
      },
    },
  });

  if (!membership) {
    throw new AppError("Workspace not found", 404);
  }

  return membership;
};

const assertWorkspaceRole = (membership, allowedRoles) => {
  if (!allowedRoles.includes(membership.role)) {
    throw new AppError("You do not have permission to perform this action", 403);
  }
};

const formatWorkspace = (membership) => ({
  ...membership.workspace,
  role: membership.role,
});

const createWorkspace = async (userId, { name }) => {
  const workspace = await prisma.workspace.create({
    data: {
      name,
      members: {
        create: {
          userId,
          role: "OWNER",
        },
      },
    },
    select: workspaceSelect,
  });

  return {
    ...workspace,
    role: "OWNER",
  };
};

const listWorkspaces = async (userId, query) => {
  return paginate({
    page: query.page,
    limit: query.limit,
    count: () => prisma.workspaceMember.count({ where: { userId } }),
    findMany: async ({ skip, take }) => {
      const memberships = await prisma.workspaceMember.findMany({
        where: { userId },
        include: {
          workspace: {
            select: workspaceSelect,
          },
        },
        orderBy: {
          createdAt: "asc",
        },
        skip,
        take,
      });

      return memberships.map(formatWorkspace);
    },
  });
};

const getWorkspace = async (userId, workspaceId) => {
  const membership = await findMembership(userId, workspaceId);
  return formatWorkspace(membership);
};

const updateWorkspace = async (userId, workspaceId, { name }) => {
  const membership = await findMembership(userId, workspaceId);
  assertWorkspaceRole(membership, ["OWNER", "ADMIN"]);

  const workspace = await prisma.workspace.update({
    where: { id: workspaceId },
    data: { name },
    select: workspaceSelect,
  });

  return {
    ...workspace,
    role: membership.role,
  };
};

const listWorkspaceMembers = async (userId, workspaceId, query) => {
  await findMembership(userId, workspaceId);

  return paginate({
    page: query.page,
    limit: query.limit,
    count: () => prisma.workspaceMember.count({ where: { workspaceId } }),
    findMany: ({ skip, take }) =>
      prisma.workspaceMember.findMany({
        where: { workspaceId },
        select: memberSelect,
        orderBy: {
          createdAt: "asc",
        },
        skip,
        take,
      }),
  });
};

module.exports = {
  assertWorkspaceRole,
  createWorkspace,
  findMembership,
  getWorkspace,
  listWorkspaceMembers,
  listWorkspaces,
  updateWorkspace,
};
