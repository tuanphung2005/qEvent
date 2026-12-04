-- Snapshot the price at hold time. Without it a replay after a price edit can
-- confirm the order at the new price when the original response was lost.

ALTER TABLE "Reservation" ADD COLUMN "unitPrice" DOUBLE PRECISION NOT NULL DEFAULT 0;

UPDATE "Reservation" AS r
SET "unitPrice" = t."price"
FROM "TicketType" AS t
WHERE r."ticketTypeId" = t."id";
