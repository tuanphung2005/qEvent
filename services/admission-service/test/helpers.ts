import crypto from "node:crypto";
import { createApp } from "../src/app";
import type { Deps } from "../src/deps";
import { prisma } from "../src/lib/prisma";
import { generateTotp, signQrToken } from "../src/lib/qr";
import type { ServiceResult } from "../src/lib/result";
import type {
  DownstreamResponse,
  EventClient,
  ReservationRequest,
} from "../src/services/event-client";
import type {
  CheckoutResult,
  NormalizedIpn,
  PaymentGateway,
  PaymentProvider,
  QueryResult,
  RefundResult,
} from "../src/services/payment-gateway";

export { prisma };

/** Test double: no network, no signatures. Production code has no such path. */
export class FakePaymentGateway implements PaymentGateway {
  refundCalls = 0;
  refundOk = true;
  queryStatus: QueryResult["status"] = "NOT_FOUND";
  readonly refundMode: "provider" | "manual";

  constructor(
    readonly provider: PaymentProvider,
    refundMode: "provider" | "manual" = "provider"
  ) {
    this.refundMode = refundMode;
  }

  async createCheckout(input: { transactionId: string }): Promise<CheckoutResult> {
    return { checkoutUrl: `https://pay.test/${this.provider}/${input.transactionId}` };
  }

  parseIpn(input: { query?: Record<string, unknown>; body?: unknown }): NormalizedIpn | null {
    const source = (input.body ?? input.query ?? {}) as Record<string, unknown>;
    if (typeof source.transactionId !== "string" || source.amount === undefined) return null;
    const amount = Number(source.amount);
    if (!Number.isFinite(amount)) return null;
    return {
      transactionId: source.transactionId,
      provider: this.provider,
      status: source.status === "FAILED" ? "FAILED" : "SUCCESS",
      amount,
      providerTxnId: String(source.providerTxnId ?? `test-${source.transactionId}`),
      resultCode: String(source.resultCode ?? "00"),
      raw: source,
    };
  }

  ipnResponse(result: ServiceResult): { status: number; body: unknown } {
    if (this.provider === "PAYOS") {
      return { status: 200, body: { success: result.status < 300 } };
    }
    if (result.status >= 200 && result.status < 300) return { status: 204, body: null };
    return { status: result.status, body: result.body };
  }

  async refund(): Promise<RefundResult> {
    this.refundCalls += 1;
    return this.refundOk
      ? { ok: true, providerRefundId: `fake-refund-${this.refundCalls}` }
      : { ok: false, reason: "PROVIDER_DOWN" };
  }

  async query(): Promise<QueryResult> {
    return { status: this.queryStatus };
  }
}

export function makeTestApp(overrides: Partial<Deps> = {}) {
  const payments = overrides.payments ?? {
    PAYOS: new FakePaymentGateway("PAYOS"),
    MOMO: new FakePaymentGateway("MOMO"),
  };
  return createApp({ ...overrides, payments });
}

export class FakeEventClient implements EventClient {
  createCalls: ReservationRequest[] = [];
  releaseCalls: string[] = [];
  accessCalls: Array<{ eventId: string; userId: string; role: string }> = [];
  assignmentCalls: string[] = [];
  clearAssignmentCalls: string[] = [];
  accessAllowed = true;
  eventBody: unknown = { event: { id: "event-1", ticketTypes: [] } };
  accessError: Error | null = null;
  assignmentStatus = 200;
  assignmentBody: unknown = { assignments: [] };
  clearAssignmentStatus = 200;

  constructor(
    private readonly create: (
      input: ReservationRequest
    ) => DownstreamResponse | Promise<DownstreamResponse> = () => ({
      status: 201,
      body: { reservationId: crypto.randomUUID(), status: "CONFIRMED" },
    }),
    private readonly release: (
      operationId: string
    ) => DownstreamResponse | Promise<DownstreamResponse> = () => ({ status: 200, body: {} })
  ) {}

  async createReservation(input: ReservationRequest): Promise<DownstreamResponse> {
    this.createCalls.push(input);
    return this.create(input);
  }

  async releaseReservation(operationId: string): Promise<DownstreamResponse> {
    this.releaseCalls.push(operationId);
    return this.release(operationId);
  }

  async getEvent(eventId: string): Promise<DownstreamResponse> {
    return { status: 200, body: this.eventBody };
  }

  async checkEventAccess(input: {
    eventId: string;
    userId: string;
    role: string;
  }): Promise<DownstreamResponse> {
    this.accessCalls.push(input);
    if (this.accessError) throw this.accessError;
    return { status: 200, body: { allowed: this.accessAllowed } };
  }

  async listUserAssignments(userId: string): Promise<DownstreamResponse> {
    this.assignmentCalls.push(userId);
    return { status: this.assignmentStatus, body: this.assignmentBody };
  }

  async clearUserAssignments(userId: string): Promise<DownstreamResponse> {
    this.clearAssignmentCalls.push(userId);
    return { status: this.clearAssignmentStatus, body: { removed: 0 } };
  }
}

type App = ReturnType<typeof createApp>["app"];

export async function call(
  app: App,
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string;
    headers?: Record<string, string>;
  } = {}
): Promise<{ status: number; data: any; headers: Headers }> {
  const headers: Record<string, string> = { ...options.headers };
  if (options.body !== undefined) headers["content-type"] = "application/json";
  if (options.token) headers.authorization = `Bearer ${options.token}`;

  const response = await app.handle(
    new Request(`http://localhost${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    })
  );

  const text = await response.text();
  return {
    status: response.status,
    data: text ? JSON.parse(text) : null,
    headers: response.headers,
  };
}

export async function registerAttendee(app: App): Promise<{ token: string; userId: string }> {
  const email = `user-${crypto.randomUUID()}@test.local`;
  const result = await call(app, "/api/auth/register", {
    method: "POST",
    body: { email, password: "password123", fullName: "Test User" },
  });
  if (result.status !== 201) throw new Error(`register failed: ${JSON.stringify(result.data)}`);
  return { token: result.data.token, userId: result.data.user.id };
}

async function registerWithRole(app: App, role: "STAFF" | "ORGANIZER") {
  const created = await registerAttendee(app);
  await prisma.user.update({ where: { id: created.userId }, data: { role } });
  const user = await prisma.user.findUniqueOrThrow({ where: { id: created.userId } });
  const login = await call(app, "/api/auth/login", {
    method: "POST",
    body: { email: user.email, password: "password123" },
  });
  if (login.status !== 200) throw new Error(`staff login failed: ${JSON.stringify(login.data)}`);
  return { token: login.data.token as string, userId: created.userId };
}

export function registerStaff(app: App) {
  return registerWithRole(app, "STAFF");
}

export function registerOrganizer(app: App) {
  return registerWithRole(app, "ORGANIZER");
}

export async function buyTicket(
  app: App,
  token: string,
  input: {
    eventId?: string;
    ticketTypeId?: string;
    quantity?: number;
    paymentMethod?: PaymentProvider;
  } = {}
) {
  const result = await call(app, "/api/orders", {
    method: "POST",
    token,
    headers: { "idempotency-key": crypto.randomUUID() },
    body: {
      eventId: input.eventId ?? "event-1",
      ticketTypeId: input.ticketTypeId ?? "ticket-type-1",
      quantity: input.quantity ?? 1,
      paymentMethod: input.paymentMethod ?? "PAYOS",
    },
  });
  if (result.status !== 201) throw new Error(`order failed: ${JSON.stringify(result.data)}`);
  return result.data.order;
}

/** Completes a provider callback through the real IPN route and returns the order. */
export async function payOrder(
  app: App,
  token: string,
  payment: { transactionId: string; provider: string; amount: number },
  orderId: string,
  status: "SUCCESS" | "FAILED" = "SUCCESS"
) {
  const fields = {
    transactionId: payment.transactionId,
    amount: String(payment.amount),
    status,
    providerTxnId: `test-${payment.transactionId}`,
  };
  const result =
    payment.provider === "PAYOS"
      ? await call(app, "/api/payments/payos/webhook", { method: "POST", body: fields })
      : await call(app, "/api/payments/momo/ipn", { method: "POST", body: fields });
  if (result.status >= 300) {
    throw new Error(`payment failed: ${JSON.stringify(result.data)}`);
  }
  const order = await call(app, `/api/orders/${orderId}`, { token });
  if (order.status !== 200) throw new Error(`order failed: ${JSON.stringify(order.data)}`);
  return order.data.order;
}

export function qrFor(
  deps: Deps,
  ticket: { id: string; eventId: string; qrSecret: string },
  atMs: number
): string {
  return signQrToken(
    {
      tid: ticket.id,
      eid: ticket.eventId,
      code: generateTotp(ticket.qrSecret, atMs),
      iat: Math.floor(atMs / 1000),
    },
    deps.keys.privateKey
  );
}
