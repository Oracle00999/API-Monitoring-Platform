const { z } = require("zod");

const webhookUrlSchema = z
  .string()
  .trim()
  .url()
  .max(2048)
  .refine((value) => ["http:", "https:"].includes(new URL(value).protocol), {
    message: "URL must use http or https",
  });

const workspaceIdParam = z.object({
  workspaceId: z.string().uuid(),
});

const channelParams = workspaceIdParam.extend({
  channelId: z.string().uuid(),
});

const createAlertChannelSchema = z.object({
  params: workspaceIdParam,
  body: z.object({
    name: z.string().trim().min(1).max(100),
    type: z.enum(["WEBHOOK"]).default("WEBHOOK"),
    url: webhookUrlSchema,
    isActive: z.boolean().default(true),
  }),
});

const updateAlertChannelSchema = z.object({
  params: channelParams,
  body: z
    .object({
      name: z.string().trim().min(1).max(100).optional(),
      url: webhookUrlSchema.optional(),
      isActive: z.boolean().optional(),
    })
    .refine((body) => Object.keys(body).length > 0, {
      message: "At least one field is required",
    }),
});

const channelParamsSchema = z.object({
  params: channelParams,
});

const listAlertChannelsSchema = z.object({
  params: workspaceIdParam,
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
});

const listAlertEventsSchema = z.object({
  params: workspaceIdParam,
  query: z.object({
    eventType: z.enum(["INCIDENT_OPENED", "INCIDENT_RESOLVED"]).optional(),
    deliveryStatus: z.enum(["PENDING", "SENT", "FAILED"]).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
});

module.exports = {
  channelParamsSchema,
  createAlertChannelSchema,
  listAlertChannelsSchema,
  listAlertEventsSchema,
  updateAlertChannelSchema,
};
