-- Preserve the order the organizer entered for poll options. Before this,
-- Postgres could return the rows in any order, so reloading a poll shuffled
-- its answer buttons and a title-only edit looked like an option change.

ALTER TABLE "PollOption" ADD COLUMN "orderNum" INTEGER NOT NULL DEFAULT 0;

CREATE INDEX "PollOption_pollId_orderNum_idx" ON "PollOption"("pollId", "orderNum");
