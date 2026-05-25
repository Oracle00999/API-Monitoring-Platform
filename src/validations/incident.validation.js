const { z } = require("zod");

const workspaceIdParam = z.object({
  workspaceId: z.string().uuid(),
});

const monitorIdParam = workspaceIdParam.extend({
  monitorId: z.string().uuid(),
});

const incidentIdParam = workspaceIdParam.extend({
  incidentId: z.string().uuid(),
});

const incidentQuerySchema = z.object({
  status: z.enum(["OPEN", "RESOLVED"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const listWorkspaceIncidentsSchema = z.object({
  params: workspaceIdParam,
  query: incidentQuerySchema,
});

const listMonitorIncidentsSchema = z.object({
  params: monitorIdParam,
  query: incidentQuerySchema,
});

const incidentParamsSchema = z.object({
  params: incidentIdParam,
});

module.exports = {
  incidentParamsSchema,
  listMonitorIncidentsSchema,
  listWorkspaceIncidentsSchema,
};
