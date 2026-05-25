const { prisma } = require("../config/prisma");
const { logger } = require("../config/logger");
const { paginate } = require("../utils/pagination");
const { findMembership } = require("./workspace.service");

const alertEventSelect = {
  id: true,
  workspaceId: true,
  monitorId: true,
  incidentId: true,
  alertChannelId: true,
  eventType: true,
  deliveryStatus: true,
  responseStatusCode: true,
  errorMessage: true,
  payload: true,
  sentAt: true,
  createdAt: true,
  updatedAt: true,
  alertChannel: {
    select: {
      id: true,
      name: true,
      type: true,
      isActive: true,
    },
  },
};

const createTimeoutSignal = (timeoutMs) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  return {
    signal: controller.signal,
    clear: () => clearTimeout(timeout),
  };
};

const normalizeDeliveryError = (error) => {
  if (error.name === "AbortError") {
    return "Webhook request timed out";
  }

  return error.message || "Webhook request failed";
};

const buildAlertPayload = (eventType, incident) => ({
  eventType,
  workspaceId: incident.workspaceId,
  monitor: {
    id: incident.monitor.id,
    name: incident.monitor.name,
    url: incident.monitor.url,
    status: incident.monitor.status,
  },
  incident: {
    id: incident.id,
    status: incident.status,
    failureReason: incident.failureReason,
    startedAt: incident.startedAt,
    resolvedAt: incident.resolvedAt,
    durationMs: incident.durationMs,
  },
});

const deliverWebhook = async (channel, payload) => {
  const timeout = createTimeoutSignal(10000);

  try {
    const response = await fetch(channel.url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "user-agent": "api-monitoring-platform/1.0",
      },
      body: JSON.stringify(payload),
      signal: timeout.signal,
    });

    return {
      deliveryStatus: response.ok ? "SENT" : "FAILED",
      responseStatusCode: response.status,
      errorMessage: response.ok ? null : `Webhook returned HTTP ${response.status}`,
      sentAt: new Date(),
    };
  } catch (error) {
    return {
      deliveryStatus: "FAILED",
      responseStatusCode: null,
      errorMessage: normalizeDeliveryError(error),
      sentAt: new Date(),
    };
  } finally {
    timeout.clear();
  }
};

const createAlertEvent = async (channel, incident, eventType, payload, deliveryResult) => {
  return prisma.alertEvent.create({
    data: {
      workspaceId: incident.workspaceId,
      monitorId: incident.monitorId,
      incidentId: incident.id,
      alertChannelId: channel.id,
      eventType,
      payload,
      ...deliveryResult,
    },
    select: alertEventSelect,
  });
};

const dispatchIncidentAlert = async (eventType, incident) => {
  const channels = await prisma.alertChannel.findMany({
    where: {
      workspaceId: incident.workspaceId,
      isActive: true,
    },
  });

  if (channels.length === 0) {
    return [];
  }

  const payload = buildAlertPayload(eventType, incident);
  const events = [];

  for (const channel of channels) {
    const deliveryResult = await deliverWebhook(channel, payload);
    const event = await createAlertEvent(channel, incident, eventType, payload, deliveryResult);
    events.push(event);

    if (deliveryResult.deliveryStatus === "FAILED") {
      logger.warn(
        {
          alertChannelId: channel.id,
          incidentId: incident.id,
          eventType,
          errorMessage: deliveryResult.errorMessage,
        },
        "Alert webhook delivery failed"
      );
    }
  }

  return events;
};

const dispatchIncidentAlerts = async ({ openedIncident, resolvedIncident }) => {
  const alertEvents = [];

  if (openedIncident) {
    alertEvents.push(...(await dispatchIncidentAlert("INCIDENT_OPENED", openedIncident)));
  }

  if (resolvedIncident) {
    alertEvents.push(...(await dispatchIncidentAlert("INCIDENT_RESOLVED", resolvedIncident)));
  }

  return alertEvents;
};

const listAlertEvents = async (userId, workspaceId, query) => {
  await findMembership(userId, workspaceId);

  const where = {
    workspaceId,
    ...(query.eventType ? { eventType: query.eventType } : {}),
    ...(query.deliveryStatus ? { deliveryStatus: query.deliveryStatus } : {}),
  };

  return paginate({
    page: query.page,
    limit: query.limit,
    count: () => prisma.alertEvent.count({ where }),
    findMany: ({ skip, take }) =>
      prisma.alertEvent.findMany({
        where,
        select: alertEventSelect,
        orderBy: {
          createdAt: "desc",
        },
        skip,
        take,
      }),
  });
};

module.exports = {
  dispatchIncidentAlerts,
  listAlertEvents,
};
