CREATE TYPE "IncidentStatus" AS ENUM ('OPEN', 'RESOLVED');

CREATE TABLE "incidents" (
  "id" TEXT NOT NULL,
  "workspace_id" TEXT NOT NULL,
  "monitor_id" TEXT NOT NULL,
  "status" "IncidentStatus" NOT NULL DEFAULT 'OPEN',
  "failure_reason" TEXT,
  "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "resolved_at" TIMESTAMP(3),
  "duration_ms" INTEGER,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "incidents_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "incidents_workspace_id_idx" ON "incidents"("workspace_id");
CREATE INDEX "incidents_monitor_id_idx" ON "incidents"("monitor_id");
CREATE INDEX "incidents_status_idx" ON "incidents"("status");

ALTER TABLE "incidents" ADD CONSTRAINT "incidents_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "incidents" ADD CONSTRAINT "incidents_monitor_id_fkey" FOREIGN KEY ("monitor_id") REFERENCES "monitors"("id") ON DELETE CASCADE ON UPDATE CASCADE;
