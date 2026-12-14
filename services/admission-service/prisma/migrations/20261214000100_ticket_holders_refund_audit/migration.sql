-- Per-ticket holders and manual-refund audit. All columns nullable, so the
-- existing orders and tickets stay valid.
ALTER TABLE "Order"
  ADD COLUMN "attendees" JSONB,
  ADD COLUMN "refundReference" TEXT,
  ADD COLUMN "refundNote" TEXT,
  ADD COLUMN "refundApprovedBy" TEXT;

ALTER TABLE "Ticket"
  ADD COLUMN "holderName" TEXT,
  ADD COLUMN "holderEmail" TEXT;
