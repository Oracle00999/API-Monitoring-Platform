CREATE TYPE "CheckStatus" AS ENUM ('SUCCESS', 'FAILURE');

CREATE TABLE "check_results" (
  "id" TEXT NOT NULL,
  "monitor_id" TEXT NOT NULL,
  "status" "CheckStatus" NOT NULL,
  "response_status_code" INTEGER,
  "response_time_ms" INTEGER,
  "error_message" TEXT,
  "checked_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "check_results_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "check_results_monitor_id_idx" ON "check_results"("monitor_id");
CREATE INDEX "check_results_checked_at_idx" ON "check_results"("checked_at");

ALTER TABLE "check_results" ADD CONSTRAINT "check_results_monitor_id_fkey" FOREIGN KEY ("monitor_id") REFERENCES "monitors"("id") ON DELETE CASCADE ON UPDATE CASCADE;
