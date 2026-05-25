ALTER TABLE "monitors" ADD COLUMN "failure_threshold" INTEGER NOT NULL DEFAULT 3;
ALTER TABLE "monitors" ADD COLUMN "recovery_threshold" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "monitors" ADD COLUMN "consecutive_failures" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "monitors" ADD COLUMN "consecutive_successes" INTEGER NOT NULL DEFAULT 0;
