-- Real payment providers: per-provider request reference, pay create date and
-- the raw callback payload for reconciliation.
ALTER TABLE "PaymentTransaction"
  ADD COLUMN "providerRequestId" TEXT,
  ADD COLUMN "providerCreateDate" TEXT,
  ADD COLUMN "providerResultCode" TEXT,
  ADD COLUMN "providerPayload" JSONB;

CREATE UNIQUE INDEX "PaymentTransaction_providerRequestId_key"
  ON "PaymentTransaction"("providerRequestId");
