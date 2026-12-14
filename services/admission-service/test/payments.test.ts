import crypto from "node:crypto";
import { beforeAll, describe, expect, it } from "bun:test";
import { InfraError } from "../src/lib/resilient-fetch";
import { cancelOrder, approveRefund, expirePendingPayments, refundPercentFor } from "../src/services/payment.service";
import { reconcileOnce } from "../src/services/order.service";
import type { PaymentProvider } from "../src/services/payment-gateway";
import {
  FakePaymentGateway,
  FakeEventClient,
  call,
  makeTestApp,
  payOrder,
  prisma,
  registerAttendee,
  registerOrganizer,
} from "./helpers";

const DAY = 86_400_000;

type PaymentBody = {
  order: {
    id: string;
    status: string;
    totalAmount: number;
    tickets: Array<{ id: string; status: string }>;
  };
  payment: {
    transactionId: string;
    provider: string;
    amount: number;
    status: string;
    checkoutUrl: string | null;
    expiresAt: string | null;
  };
};

function eventStartIn(days: number): string {
  return new Date(Date.now() + days * DAY).toISOString();
}

function pricedFake(unitPrice = 500_000, startInDays = 10) {
  const fake = new FakeEventClient(() => ({ status: 201, body: { unitPrice } }));
  fake.eventBody = {
    event: { id: "event-1", startTime: eventStartIn(startInDays), ticketTypes: [] },
  };
  return fake;
}

async function placePricedOrder(
  app: ReturnType<typeof makeTestApp>["app"],
  token: string,
  quantity = 1,
  paymentMethod: PaymentProvider = "PAYOS"
) {
  const result = await call(app, "/api/orders", {
    method: "POST",
    token,
    headers: { "idempotency-key": crypto.randomUUID() },
    body: {
      eventId: `event-pay-${crypto.randomUUID()}`,
      ticketTypeId: `ticket-type-${crypto.randomUUID()}`,
      quantity,
      paymentMethod,
    },
  });
  expect(result.status).toBe(201);
  return result.data as PaymentBody;
}

class SlowRefundGateway extends FakePaymentGateway {
  async refund() {
    this.refundCalls += 1;
    await new Promise((resolve) => setTimeout(resolve, 25));
    return { ok: true, providerRefundId: `slow-refund-${this.refundCalls}` };
  }
}

class RetryRefundGateway extends FakePaymentGateway {
  async refund() {
    this.refundCalls += 1;
    if (this.refundCalls === 1) return { ok: false, reason: "PROVIDER_DOWN" };
    await new Promise((resolve) => setTimeout(resolve, 25));
    return { ok: true, providerRefundId: `retry-refund-${this.refundCalls}` };
  }
}

class FailingQueryGateway extends FakePaymentGateway {
  async query(): Promise<never> {
    throw new InfraError("provider down");
  }
}

describe("ticket payment lifecycle", () => {
  beforeAll(async () => {
    // Park stale holds from interrupted runs so per-test assertions are stable.
    await prisma.order.updateMany({
      where: {
        status: { in: ["PENDING_PAYMENT", "PENDING", "PENDING_RECONCILIATION", "COMPENSATING"] },
        createdAt: { lt: new Date(Date.now() - 30 * 60_000) },
      },
      data: { status: "FAILED", failureCode: "TEST_CLEANUP" },
    });
    await prisma.order.updateMany({
      where: { status: "PENDING_PAYMENT", expiresAt: { lte: new Date() } },
      data: { status: "FAILED", failureCode: "TEST_CLEANUP" },
    });
  });

  it("creates a PENDING_PAYMENT order, transaction and pending tickets for a priced type", async () => {
    const fake = pricedFake(250_000);
    const { app } = makeTestApp({ eventClient: fake });
    const buyer = await registerAttendee(app);

    const result = await placePricedOrder(app, buyer.token, 2);
    expect(result.order.status).toBe("PENDING_PAYMENT");
    expect(result.order.totalAmount).toBe(500_000);
    expect(result.order.tickets).toHaveLength(2);
    expect(result.order.tickets.every((ticket) => ticket.status === "PENDING_PAYMENT")).toBe(true);
    expect(result.payment.status).toBe("PENDING");
    expect(result.payment.amount).toBe(500_000);
    expect(result.payment.checkoutUrl).toContain("pay.test");
    expect(fake.createCalls).toHaveLength(1);
  });

  it("lists only the caller's orders", async () => {
    const { app } = makeTestApp({ eventClient: pricedFake() });
    const buyer = await registerAttendee(app);
    const other = await registerAttendee(app);
    const created = await placePricedOrder(app, buyer.token);

    const mine = await call(app, "/api/orders/my", { token: buyer.token });
    expect(mine.status).toBe(200);
    expect(mine.data.orders.some((order: { id: string }) => order.id === created.order.id)).toBe(
      true
    );

    const theirs = await call(app, "/api/orders/my", { token: other.token });
    expect(theirs.status).toBe(200);
    expect(theirs.data.orders.some((order: { id: string }) => order.id === created.order.id)).toBe(
      false
    );
  });

  it("confirms the order and issues paid tickets on a valid IPN, exactly once", async () => {
    const { app } = makeTestApp({ eventClient: pricedFake() });
    const buyer = await registerAttendee(app);
    const created = await placePricedOrder(app, buyer.token, 2);

    const paid = await payOrder(app, buyer.token, created.payment, created.order.id);
    expect(paid.status).toBe("CONFIRMED");

    // Replay the callback: no second ticket set.
    await payOrder(app, buyer.token, created.payment, created.order.id);

    const stored = await prisma.order.findUniqueOrThrow({
      where: { id: created.order.id },
      include: { tickets: true, transactions: true },
    });
    expect(stored.status).toBe("CONFIRMED");
    expect(stored.tickets).toHaveLength(2);
    expect(stored.tickets.every((ticket) => ticket.status === "PAID")).toBe(true);
    expect(stored.transactions).toHaveLength(1);
    expect(stored.transactions[0].status).toBe("PAID");
    expect(stored.transactions[0].gatewayTxnId).toBe(`test-${created.payment.transactionId}`);
  });

  it("rejects an amount mismatch without changing state", async () => {
    const { app } = makeTestApp({ eventClient: pricedFake() });
    const buyer = await registerAttendee(app);
    const created = await placePricedOrder(app, buyer.token);

    const result = await call(app, "/api/payments/payos/webhook", {
      method: "POST",
      body: {
        transactionId: created.payment.transactionId,
        amount: "1",
        status: "SUCCESS",
      },
    });
    expect(result.status).toBe(200);
    expect(result.data.success).toBe(false);

    const stored = await prisma.order.findUniqueOrThrow({
      where: { id: created.order.id },
      include: { transactions: true },
    });
    expect(stored.status).toBe("PENDING_PAYMENT");
    expect(stored.transactions[0].status).toBe("PENDING");
  });

  it("records a failed provider attempt and keeps the hold open for retry", async () => {
    const { app } = makeTestApp({ eventClient: pricedFake() });
    const buyer = await registerAttendee(app);
    const created = await placePricedOrder(app, buyer.token);

    await payOrder(app, buyer.token, created.payment, created.order.id, "FAILED");
    const stored = await prisma.order.findUniqueOrThrow({
      where: { id: created.order.id },
      include: { transactions: true },
    });
    expect(stored.status).toBe("PENDING_PAYMENT");
    expect(stored.transactions[0].status).toBe("FAILED");

    const confirmed = await payOrder(app, buyer.token, created.payment, created.order.id);
    expect(confirmed.status).toBe("CONFIRMED");
  });

  it("expires an unpaid order, cancels its tickets and releases the reservation", async () => {
    const fake = pricedFake();
    const { app, deps } = makeTestApp({ eventClient: fake });
    const buyer = await registerAttendee(app);
    const created = await placePricedOrder(app, buyer.token);

    await prisma.order.update({
      where: { id: created.order.id },
      data: { expiresAt: new Date(Date.now() - 1_000) },
    });
    expect(await expirePendingPayments(deps)).toBeGreaterThanOrEqual(1);

    const stored = await prisma.order.findUniqueOrThrow({
      where: { id: created.order.id },
      include: { tickets: true, transactions: true },
    });
    expect(stored.status).toBe("CANCELLED");
    expect(stored.failureCode).toBe("PAYMENT_EXPIRED");
    expect(stored.tickets.every((ticket) => ticket.status === "CANCELLED")).toBe(true);
    expect(stored.transactions[0].status).toBe("CANCELLED");
    expect(fake.releaseCalls).toContain(stored.operationId);
  });

  it("confirms instead of cancelling when the provider query says paid", async () => {
    const { app, deps } = makeTestApp({ eventClient: pricedFake() });
    const buyer = await registerAttendee(app);
    const created = await placePricedOrder(app, buyer.token);
    const gateway = deps.payments.PAYOS as FakePaymentGateway;
    gateway.queryStatus = "PAID";

    await prisma.order.update({
      where: { id: created.order.id },
      data: { expiresAt: new Date(Date.now() - 1_000) },
    });
    await expirePendingPayments(deps);

    const stored = await prisma.order.findUniqueOrThrow({
      where: { id: created.order.id },
      include: { tickets: true, transactions: true },
    });
    expect(stored.status).toBe("CONFIRMED");
    expect(stored.transactions[0].status).toBe("PAID");
    expect(stored.tickets.every((ticket) => ticket.status === "PAID")).toBe(true);
  });

  it("does not cancel when the provider query is unreachable", async () => {
    const gateway = new FailingQueryGateway("PAYOS");
    const { app, deps } = makeTestApp({ eventClient: pricedFake(), payments: { PAYOS: gateway } });
    const buyer = await registerAttendee(app);
    const created = await placePricedOrder(app, buyer.token);

    await prisma.order.update({
      where: { id: created.order.id },
      data: { expiresAt: new Date(Date.now() - 1_000) },
    });
    await expirePendingPayments(deps);

    const stored = await prisma.order.findUniqueOrThrow({ where: { id: created.order.id } });
    expect(stored.status).toBe("PENDING_PAYMENT");
  });

  it("retries a failed expiry release through the reconciler and ends CANCELLED", async () => {
    let releaseOk = false;
    const fake = pricedFake();
    const originalRelease = fake.releaseReservation.bind(fake);
    fake.releaseReservation = async (operationId: string) => {
      if (!releaseOk) throw new InfraError("event service down");
      return originalRelease(operationId);
    };
    const { app, deps } = makeTestApp({ eventClient: fake });
    const buyer = await registerAttendee(app);
    const created = await placePricedOrder(app, buyer.token);

    await prisma.order.update({
      where: { id: created.order.id },
      data: { expiresAt: new Date(Date.now() - 1_000) },
    });
    await expirePendingPayments(deps);

    const compensating = await prisma.order.findUniqueOrThrow({
      where: { id: created.order.id },
    });
    expect(compensating.status).toBe("COMPENSATING");

    releaseOk = true;
    await reconcileOnce(deps);

    const recovered = await prisma.order.findUniqueOrThrow({
      where: { id: created.order.id },
    });
    expect(recovered.status).toBe("CANCELLED");
  });

  it("quotes the time-based refund policy", async () => {
    const start = new Date(Date.now() + 5 * DAY);
    expect(refundPercentFor(new Date(Date.now() + 8 * DAY), new Date())).toBe(100);
    expect(refundPercentFor(start, new Date())).toBe(50);
    expect(refundPercentFor(new Date(Date.now() + 2 * DAY), new Date())).toBe(0);

    const { app } = makeTestApp({ eventClient: pricedFake(500_000, 5) });
    const buyer = await registerAttendee(app);
    const created = await placePricedOrder(app, buyer.token);
    await payOrder(app, buyer.token, created.payment, created.order.id);

    const quote = await call(app, `/api/orders/${created.order.id}/refund-quote`, {
      token: buyer.token,
    });
    expect(quote.status).toBe(200);
    expect(quote.data.refund.percent).toBe(50);
    expect(quote.data.refund.amount).toBe(250_000);
  });

  it("cancels an unpaid order and releases the reservation without a refund", async () => {
    const fake = pricedFake();
    const { app } = makeTestApp({ eventClient: fake });
    const buyer = await registerAttendee(app);
    const created = await placePricedOrder(app, buyer.token);

    const result = await call(app, `/api/orders/${created.order.id}/cancel`, {
      method: "POST",
      token: buyer.token,
      body: { reason: "changed mind" },
    });
    expect(result.status).toBe(200);
    expect(result.data.order.status).toBe("CANCELLED");
    expect(result.data.refund.amount).toBe(0);

    const stored = await prisma.order.findUniqueOrThrow({
      where: { id: created.order.id },
      include: { tickets: true, transactions: true },
    });
    expect(stored.tickets.every((ticket) => ticket.status === "CANCELLED")).toBe(true);
    expect(stored.transactions[0].status).toBe("CANCELLED");
    expect(fake.releaseCalls).toContain(stored.operationId);
  });

  it("refunds a confirmed order, cancels tickets and releases quota", async () => {
    const fake = pricedFake(500_000, 5);
    const { app, deps } = makeTestApp({ eventClient: fake });
    const buyer = await registerAttendee(app);
    const created = await placePricedOrder(app, buyer.token);
    await payOrder(app, buyer.token, created.payment, created.order.id);

    const result = await call(app, `/api/orders/${created.order.id}/cancel`, {
      method: "POST",
      token: buyer.token,
      body: {},
    });
    expect(result.status).toBe(200);
    expect(result.data.order.status).toBe("REFUNDED");
    expect(result.data.refund.amount).toBe(250_000);
    expect((deps.payments.PAYOS as FakePaymentGateway).refundCalls).toBe(1);

    const stored = await prisma.order.findUniqueOrThrow({
      where: { id: created.order.id },
      include: { tickets: true, transactions: true },
    });
    expect(stored.tickets.every((ticket) => ticket.status === "CANCELLED")).toBe(true);
    expect(stored.transactions[0].status).toBe("REFUNDED");
    expect(stored.refundAmount).toBe(250_000);
    expect(fake.releaseCalls).toContain(stored.operationId);
  });

  it("marks a PayOS refund as manual and lets the organizer confirm it", async () => {
    const gateway = new FakePaymentGateway("PAYOS", "manual");
    const { app } = makeTestApp({
      eventClient: pricedFake(500_000, 5),
      payments: { PAYOS: gateway },
    });
    const buyer = await registerAttendee(app);
    const organizer = await registerOrganizer(app);
    const created = await placePricedOrder(app, buyer.token);
    await payOrder(app, buyer.token, created.payment, created.order.id);

    const cancelled = await call(app, `/api/orders/${created.order.id}/cancel`, {
      method: "POST",
      token: buyer.token,
      body: {},
    });
    expect(cancelled.status).toBe(200);
    expect(cancelled.data.order.status).toBe("REFUND_PENDING");
    expect(cancelled.data.refund.pending).toBe(true);
    expect(gateway.refundCalls).toBe(0);
    const pending = await prisma.order.findUniqueOrThrow({
      where: { id: created.order.id },
      include: { transactions: true },
    });
    expect(pending.transactions[0].status).toBe("REFUND_PENDING");

    const missingReference = await call(
      app,
      `/api/orders/${created.order.id}/approve-refund`,
      {
        method: "POST",
        token: organizer.token,
        body: {},
      }
    );
    expect(missingReference.status).toBe(422);
    expect(missingReference.data.code).toBe("REFUND_REFERENCE_REQUIRED");

    const approved = await call(app, `/api/orders/${created.order.id}/approve-refund`, {
      method: "POST",
      token: organizer.token,
      body: { reference: "VCB-123456", note: "Đã chuyển khoản cho khách" },
    });
    expect(approved.status).toBe(200);
    expect(approved.data.order.status).toBe("REFUNDED");
    expect(gateway.refundCalls).toBe(0);
    const stored = await prisma.order.findUniqueOrThrow({
      where: { id: created.order.id },
      include: { transactions: true },
    });
    expect(stored.status).toBe("REFUNDED");
    expect(stored.refundReference).toBe("VCB-123456");
    expect(stored.refundNote).toBe("Đã chuyển khoản cho khách");
    expect(stored.refundApprovedBy).toBe(organizer.userId);
    expect(stored.transactions[0].status).toBe("REFUNDED");
  });

  it("blocks cancellation when a ticket was already checked in", async () => {
    const { app } = makeTestApp({ eventClient: pricedFake() });
    const buyer = await registerAttendee(app);
    const created = await placePricedOrder(app, buyer.token);
    const paid = await payOrder(app, buyer.token, created.payment, created.order.id);

    await prisma.ticket.update({
      where: { id: paid.tickets[0].id },
      data: { status: "CHECKED_IN", checkedInAt: new Date() },
    });

    const result = await call(app, `/api/orders/${created.order.id}/cancel`, {
      method: "POST",
      token: buyer.token,
      body: {},
    });
    expect(result.status).toBe(409);
    expect(result.data.code).toBe("TICKET_ALREADY_USED");
  });

  it("marks REFUND_PENDING when the provider refund fails, then the organizer can approve it", async () => {
    const gateway = new RetryRefundGateway("PAYOS");
    const { app, deps } = makeTestApp({
      eventClient: pricedFake(500_000, 5),
      payments: { PAYOS: gateway },
    });
    const buyer = await registerAttendee(app);
    const organizer = await registerOrganizer(app);
    const created = await placePricedOrder(app, buyer.token);
    await payOrder(app, buyer.token, created.payment, created.order.id);

    const cancelled = await call(app, `/api/orders/${created.order.id}/cancel`, {
      method: "POST",
      token: buyer.token,
      body: {},
    });
    expect(cancelled.status).toBe(200);
    expect(cancelled.data.order.status).toBe("REFUND_PENDING");
    expect(cancelled.data.refund.pending).toBe(true);

    const approved = await call(app, `/api/orders/${created.order.id}/approve-refund`, {
      method: "POST",
      token: organizer.token,
    });
    expect(approved.status).toBe(200);
    expect(approved.data.order.status).toBe("REFUNDED");
    expect(gateway.refundCalls).toBe(2);

    const stored = await prisma.order.findUniqueOrThrow({
      where: { id: created.order.id },
      include: { transactions: true },
    });
    expect(stored.status).toBe("REFUNDED");
    expect(stored.transactions[0].status).toBe("REFUNDED");
    expect(stored.transactions[0].providerRefundId).toBe("retry-refund-2");
  });

  it("records a late IPN after expiry without issuing tickets", async () => {
    const { app, deps } = makeTestApp({ eventClient: pricedFake() });
    const buyer = await registerAttendee(app);
    const created = await placePricedOrder(app, buyer.token);

    await prisma.order.update({
      where: { id: created.order.id },
      data: { expiresAt: new Date(Date.now() - 1_000) },
    });
    await expirePendingPayments(deps);

    await payOrder(app, buyer.token, created.payment, created.order.id);

    const stored = await prisma.order.findUniqueOrThrow({
      where: { id: created.order.id },
      include: { tickets: true, transactions: true },
    });
    expect(stored.status).toBe("CANCELLED");
    expect(stored.failureCode).toBe("PAYMENT_AFTER_CLOSE");
    expect(stored.tickets.every((ticket) => ticket.status === "CANCELLED")).toBe(true);
    expect(stored.transactions[0].status).toBe("PAID");
  });

  it("resumes a priced order into payment when the reservation is retried", async () => {
    let attempts = 0;
    const fake = new FakeEventClient(() => {
      attempts += 1;
      return attempts === 1
        ? { status: 503, body: { code: "EVENT_UNAVAILABLE" } }
        : { status: 201, body: { unitPrice: 500_000 } };
    });
    fake.eventBody = {
      event: { id: "event-1", startTime: eventStartIn(10), ticketTypes: [] },
    };
    const { app, deps } = makeTestApp({ eventClient: fake });
    const buyer = await registerAttendee(app);

    const created = await call(app, "/api/orders", {
      method: "POST",
      token: buyer.token,
      headers: { "idempotency-key": crypto.randomUUID() },
      body: {
        eventId: `event-reconcile-${crypto.randomUUID()}`,
        ticketTypeId: "tt-reconcile",
        quantity: 1,
        paymentMethod: "MOMO",
      },
    });
    expect(created.status).toBe(202);

    await reconcileOnce(deps);

    const stored = await prisma.order.findUniqueOrThrow({
      where: { id: created.data.order.id },
      include: { tickets: true, transactions: true },
    });
    expect(stored.status).toBe("PENDING_PAYMENT");
    expect(stored.paymentMethod).toBe("MOMO");
    expect(stored.transactions).toHaveLength(1);
    expect(stored.transactions[0].status).toBe("PENDING");
    expect(stored.tickets.every((ticket) => ticket.status === "PENDING_PAYMENT")).toBe(true);

    const detail = await call(app, `/api/orders/${stored.id}`, { token: buyer.token });
    expect(detail.data.payment?.transactionId).toBe(stored.transactions[0].id);
    const paid = await payOrder(app, buyer.token, detail.data.payment, stored.id);
    expect(paid.status).toBe("CONFIRMED");
  });

  it("only refunds once when two cancels race", async () => {
    const gateway = new SlowRefundGateway("PAYOS");
    const { app, deps } = makeTestApp({
      eventClient: pricedFake(500_000, 5),
      payments: { PAYOS: gateway },
    });
    const buyer = await registerAttendee(app);
    const created = await placePricedOrder(app, buyer.token);
    await payOrder(app, buyer.token, created.payment, created.order.id);

    const [first, second] = await Promise.all([
      cancelOrder(deps, created.order.id, undefined),
      cancelOrder(deps, created.order.id, undefined),
    ]);

    expect(gateway.refundCalls).toBe(1);
    expect([first.status, second.status].sort()).toEqual([200, 409]);
    const stored = await prisma.order.findUniqueOrThrow({
      where: { id: created.order.id },
      include: { transactions: true },
    });
    expect(stored.status).toBe("REFUNDED");
    expect(stored.transactions[0].status).toBe("REFUNDED");
  });

  it("only refunds once when two approvals race", async () => {
    const gateway = new RetryRefundGateway("PAYOS");
    const { app, deps } = makeTestApp({
      eventClient: pricedFake(500_000, 5),
      payments: { PAYOS: gateway },
    });
    const buyer = await registerAttendee(app);
    const created = await placePricedOrder(app, buyer.token);
    await payOrder(app, buyer.token, created.payment, created.order.id);

    const cancelled = await call(app, `/api/orders/${created.order.id}/cancel`, {
      method: "POST",
      token: buyer.token,
      body: {},
    });
    expect(cancelled.data.order.status).toBe("REFUND_PENDING");

    const [first, second] = await Promise.all([
      approveRefund(deps, created.order.id),
      approveRefund(deps, created.order.id),
    ]);

    expect(gateway.refundCalls).toBe(2); // one failed cancel refund + one approval
    expect([first.status, second.status].sort()).toEqual([200, 409]);
    const stored = await prisma.order.findUniqueOrThrow({
      where: { id: created.order.id },
      include: { transactions: true },
    });
    expect(stored.status).toBe("REFUNDED");
    expect(stored.transactions[0].status).toBe("REFUNDED");
  });

  it("ignores a replayed success callback after a refund", async () => {
    const { app, deps } = makeTestApp({ eventClient: pricedFake(500_000, 5) });
    const buyer = await registerAttendee(app);
    const created = await placePricedOrder(app, buyer.token);
    await payOrder(app, buyer.token, created.payment, created.order.id);

    const cancelled = await call(app, `/api/orders/${created.order.id}/cancel`, {
      method: "POST",
      token: buyer.token,
      body: {},
    });
    expect(cancelled.data.order.status).toBe("REFUNDED");

    await payOrder(app, buyer.token, created.payment, created.order.id);

    const stored = await prisma.order.findUniqueOrThrow({
      where: { id: created.order.id },
      include: { transactions: true },
    });
    expect(stored.status).toBe("REFUNDED");
    expect(stored.failureCode).toBeNull();
    expect(stored.transactions[0].status).toBe("REFUNDED");
  });

  it("refuses to refund an order that has no online payment", async () => {
    const fake = pricedFake(500_000, 5);
    const { app, deps } = makeTestApp({ eventClient: fake });
    const buyer = await registerAttendee(app);

    const order = await prisma.order.create({
      data: {
        userId: buyer.userId,
        eventId: `event-legacy-${crypto.randomUUID()}`,
        ticketTypeId: "tt-legacy",
        idempotencyKey: crypto.randomUUID(),
        operationId: crypto.randomUUID(),
        status: "CONFIRMED",
        quantity: 1,
        totalAmount: 500_000,
        source: "PURCHASE",
      },
    });
    await prisma.ticket.create({
      data: {
        orderId: order.id,
        userId: buyer.userId,
        eventId: order.eventId,
        ticketTypeId: order.ticketTypeId,
        status: "PAID",
        qrSecret: crypto.randomBytes(20).toString("hex"),
      },
    });

    const cancelled = await cancelOrder(deps, order.id, undefined);
    expect(cancelled.status).toBe(409);
    expect((cancelled.body as { code: string }).code).toBe("REFUND_REQUIRES_MANUAL_REVIEW");
    expect(fake.releaseCalls).toHaveLength(0);
    expect((await prisma.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe(
      "CONFIRMED"
    );

    await prisma.order.update({
      where: { id: order.id },
      data: { status: "REFUND_PENDING", refundAmount: 250_000 },
    });
    const approved = await approveRefund(deps, order.id);
    expect(approved.status).toBe(409);
    expect((approved.body as { code: string }).code).toBe("REFUND_REQUIRES_MANUAL_REVIEW");
    expect((await prisma.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe(
      "REFUND_PENDING"
    );
  });

  it("rejects an unknown payment method before reserving seats", async () => {
    const fake = pricedFake();
    const { app } = makeTestApp({ eventClient: fake });
    const buyer = await registerAttendee(app);

    const result = await call(app, "/api/orders", {
      method: "POST",
      token: buyer.token,
      headers: { "idempotency-key": crypto.randomUUID() },
      body: {
        eventId: "event-invalid-method",
        ticketTypeId: "tt-1",
        quantity: 1,
        paymentMethod: "PAYPAL",
      },
    });
    expect(result.status).toBe(422);
    expect(result.data.code).toBe("INVALID_PAYMENT_METHOD");
    expect(fake.createCalls).toHaveLength(0);
  });

  it("requires a payment method and a configured provider", async () => {
    const fake = pricedFake();
    const { app } = makeTestApp({
      eventClient: fake,
      payments: { MOMO: new FakePaymentGateway("MOMO") },
    });
    const buyer = await registerAttendee(app);

    const missing = await call(app, "/api/orders", {
      method: "POST",
      token: buyer.token,
      headers: { "idempotency-key": crypto.randomUUID() },
      body: { eventId: "e", ticketTypeId: "t", quantity: 1 },
    });
    expect(missing.status).toBe(422);
    expect(missing.data.code).toBe("PAYMENT_METHOD_REQUIRED");

    const unavailable = await call(app, "/api/orders", {
      method: "POST",
      token: buyer.token,
      headers: { "idempotency-key": crypto.randomUUID() },
      body: { eventId: "e", ticketTypeId: "t", quantity: 1, paymentMethod: "PAYOS" },
    });
    expect(unavailable.status).toBe(503);
    expect(unavailable.data.code).toBe("PAYMENT_PROVIDER_UNAVAILABLE");
    expect(fake.createCalls).toHaveLength(0);
  });

  it("reports configured providers", async () => {
    const { app } = makeTestApp({ eventClient: pricedFake() });
    const result = await call(app, "/api/payments/providers");
    expect(result.status).toBe(200);
    expect(result.data.providers.sort()).toEqual(["MOMO", "PAYOS"]);
  });
});
