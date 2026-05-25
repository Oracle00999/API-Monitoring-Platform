const { z } = require("zod");

const workspaceIdParam = z.object({
  workspaceId: z.string().uuid(),
});

const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const listWorkspacesSchema = z.object({
  query: paginationQuerySchema,
});

const createWorkspaceSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1).max(100),
  }),
});

const workspaceParamsSchema = z.object({
  params: workspaceIdParam,
});

const listWorkspaceMembersSchema = z.object({
  params: workspaceIdParam,
  query: paginationQuerySchema,
});

const updateWorkspaceSchema = z.object({
  params: workspaceIdParam,
  body: z.object({
    name: z.string().trim().min(1).max(100),
  }),
});

module.exports = {
  createWorkspaceSchema,
  listWorkspaceMembersSchema,
  listWorkspacesSchema,
  updateWorkspaceSchema,
  workspaceParamsSchema,
};
