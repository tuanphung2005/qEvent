-- Explicit sales lifecycle. Existing events stay visible after deploy.
ALTER TABLE "Event"
  ADD COLUMN "status" TEXT NOT NULL DEFAULT 'PUBLISHED',
  ADD COLUMN "salesStartAt" TIMESTAMP(3),
  ADD COLUMN "salesEndAt" TIMESTAMP(3);
