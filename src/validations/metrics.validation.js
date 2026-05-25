const { z } = require("zod");

const workspaceIdParam = z.object({
  workspaceId: z.string().uuid(),
});

const monitorIdParam = workspaceIdParam.extend({
  monitorId: z.string().uuid(),
});

const timeRangeQuery = z.object({
  days: z.coerce.number().int().min(1).max(90).default(7),
});

const workspaceMetricsSchema = z.object({
  params: workspaceIdParam,
  query: timeRangeQuery,
});

const monitorMetricsSchema = z.object({
  params: monitorIdParam,
  query: timeRangeQuery,
});

module.exports = {
  monitorMetricsSchema,
  workspaceMetricsSchema,
};
