const { z } = require("zod");

const monitorMethodSchema = z.enum(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"]);
const httpUrlSchema = z
  .string()
  .trim()
  .url()
  .max(2048)
  .refine((value) => ["http:", "https:"].includes(new URL(value).protocol), {
    message: "URL must use http or https",
  });

const monitorBodySchema = z.object({
  name: z.string().trim().min(1).max(100),
  url: httpUrlSchema,
  method: monitorMethodSchema.default("GET"),
  expectedStatusCode: z.number().int().min(100).max(599).default(200),
  timeoutMs: z.number().int().min(1000).max(120000).default(10000),
  intervalSeconds: z.number().int().min(30).max(86400).default(300),
  failureThreshold: z.number().int().min(1).max(10).default(3),
  recoveryThreshold: z.number().int().min(1).max(10).default(1),
});

const updateMonitorBodySchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  url: httpUrlSchema.optional(),
  method: monitorMethodSchema.optional(),
  expectedStatusCode: z.number().int().min(100).max(599).optional(),
  timeoutMs: z.number().int().min(1000).max(120000).optional(),
  intervalSeconds: z.number().int().min(30).max(86400).optional(),
  failureThreshold: z.number().int().min(1).max(10).optional(),
  recoveryThreshold: z.number().int().min(1).max(10).optional(),
});

const workspaceIdParam = z.object({
  workspaceId: z.string().uuid(),
});

const monitorParams = workspaceIdParam.extend({
  monitorId: z.string().uuid(),
});

const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const createMonitorSchema = z.object({
  params: workspaceIdParam,
  body: monitorBodySchema,
});

const listMonitorsSchema = z.object({
  params: workspaceIdParam,
  query: paginationQuerySchema,
});

const monitorParamsSchema = z.object({
  params: monitorParams,
});

const listCheckResultsSchema = z.object({
  params: monitorParams,
  query: paginationQuerySchema,
});

const updateMonitorSchema = z.object({
  params: monitorParams,
  body: updateMonitorBodySchema.refine((body) => Object.keys(body).length > 0, {
    message: "At least one field is required",
  }),
});

module.exports = {
  createMonitorSchema,
  listCheckResultsSchema,
  listMonitorsSchema,
  monitorParamsSchema,
  updateMonitorSchema,
};
