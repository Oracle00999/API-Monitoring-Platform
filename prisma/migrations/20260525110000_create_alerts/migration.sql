CREATE TYPE "AlertChannelType" AS ENUM ('WEBHOOK');
CREATE TYPE "AlertEventType" AS ENUM ('INCIDENT_OPENED', 'INCIDENT_RESOLVED');
CREATE TYPE "AlertDeliveryStatus" AS ENUM ('PENDING', 'SENT', 'FAILED');

CREATE TABLE "alert_channels" (
  "id" TEXT NOT NULL,
  "workspace_id" TEXT NOT NULL,
  "type" "AlertChannelType" NOT NULL DEFAULT 'WEBHOOK',
  "name" TEXT NOT NULL,
  "url" TEXT NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "alert_channels_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "alert_events" (
  "id" TEXT NOT NULL,
  "workspace_id" TEXT NOT NULL,
  "monitor_id" TEXT,
  "incident_id" TEXT,
  "alert_channel_id" TEXT,
  "event_type" "AlertEventType" NOT NULL,
  "delivery_status" "AlertDeliveryStatus" NOT NULL DEFAULT 'PENDING',
  "response_status_code" INTEGER,
  "error_message" TEXT,
  "payload" JSONB,
  "sent_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "alert_events_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "alert_channels_workspace_id_idx" ON "alert_channels"("workspace_id");
CREATE INDEX "alert_events_workspace_id_idx" ON "alert_events"("workspace_id");
CREATE INDEX "alert_events_monitor_id_idx" ON "alert_events"("monitor_id");
CREATE INDEX "alert_events_incident_id_idx" ON "alert_events"("incident_id");
CREATE INDEX "alert_events_alert_channel_id_idx" ON "alert_events"("alert_channel_id");
CREATE INDEX "alert_events_event_type_idx" ON "alert_events"("event_type");
CREATE INDEX "alert_events_delivery_status_idx" ON "alert_events"("delivery_status");

ALTER TABLE "alert_channels" ADD CONSTRAINT "alert_channels_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "alert_events" ADD CONSTRAINT "alert_events_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "alert_events" ADD CONSTRAINT "alert_events_monitor_id_fkey" FOREIGN KEY ("monitor_id") REFERENCES "monitors"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "alert_events" ADD CONSTRAINT "alert_events_incident_id_fkey" FOREIGN KEY ("incident_id") REFERENCES "incidents"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "alert_events" ADD CONSTRAINT "alert_events_alert_channel_id_fkey" FOREIGN KEY ("alert_channel_id") REFERENCES "alert_channels"("id") ON DELETE SET NULL ON UPDATE CASCADE;
