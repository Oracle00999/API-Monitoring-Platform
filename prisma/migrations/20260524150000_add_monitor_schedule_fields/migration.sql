ALTER TABLE "monitors" ADD COLUMN "last_checked_at" TIMESTAMP(3);
ALTER TABLE "monitors" ADD COLUMN "next_check_at" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP;

CREATE INDEX "monitors_status_next_check_at_idx" ON "monitors"("status", "next_check_at");
