const bcrypt = require("bcryptjs");

const { prisma } = require("../config/prisma");
const { AppError } = require("../utils/app-error");
const { signAuthToken } = require("../utils/auth-token");

const userSelect = {
  id: true,
  email: true,
  name: true,
  createdAt: true,
  updatedAt: true,
};

const registerUser = async ({ email, name, password }) => {
  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existingUser) {
    throw new AppError("Email is already registered", 409);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const workspaceName = `${name || email}'s Workspace`;

  const { user, workspace } = await prisma.$transaction(async (tx) => {
    const createdUser = await tx.user.create({
      data: {
        email,
        name,
        passwordHash,
      },
      select: userSelect,
    });

    const createdWorkspace = await tx.workspace.create({
      data: {
        name: workspaceName,
        members: {
          create: {
            userId: createdUser.id,
            role: "OWNER",
          },
        },
      },
      select: {
        id: true,
        name: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return {
      user: createdUser,
      workspace: {
        ...createdWorkspace,
        role: "OWNER",
      },
    };
  });

  return {
    user,
    workspace,
    token: signAuthToken(user),
  };
};

const loginUser = async ({ email, password }) => {
  const userWithPassword = await prisma.user.findUnique({
    where: { email },
    select: {
      ...userSelect,
      passwordHash: true,
    },
  });

  if (!userWithPassword) {
    throw new AppError("Invalid email or password", 401);
  }

  if (!userWithPassword.passwordHash) {
    throw new AppError("Invalid email or password", 401);
  }

  const passwordMatches = await bcrypt.compare(password, userWithPassword.passwordHash);

  if (!passwordMatches) {
    throw new AppError("Invalid email or password", 401);
  }

  const { passwordHash, ...user } = userWithPassword;

  return {
    user,
    token: signAuthToken(user),
  };
};

const getUserById = async (id) => {
  const user = await prisma.user.findUnique({
    where: { id },
    select: userSelect,
  });

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user;
};

module.exports = {
  registerUser,
  loginUser,
  getUserById,
};
