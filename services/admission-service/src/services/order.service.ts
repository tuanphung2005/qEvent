import crypto from "node:crypto";
import { Prisma } from "@prisma/client";
import type { Deps } from "../deps";
import { pageResult } from "../lib/pagination";
import { InfraError } from "../lib/resilient-fetch";
import type { CurrentUser } from "../lib/auth";
import type { ServiceResult } from "../lib/result";
import { startPayment } from "./payment.service";
import type { PaymentProvider } from "./payment-gateway";
import { normalizeAttendees, type AttendeeInput } from "./attendees";
import {
  INVITE_MESSAGES,
  InviteUnavailableError,
  issueTicketsInTx,
  type OrderWithTickets,
} from "./ticket-issuer";

export type OrderInput = {
  eventId: string;
  ticketTypeId: string;
  quantity: number;
  paymentMethod?: PaymentProvider;
  attendees?: AttendeeInput[];
  /** Client IP forwarded to the provider checkout (VNPay requires it). */
  clientIp?: string;
  /** Internal only: public order routes never accept these fields. */
  source?: "PURCHASE" | "INVITE";
  inviteId?: string;
};

export type OrderListQuery = {
  eventId: string;
  status?: string;
  source?: string;
  q?: string;
  limit: number;
  cursor?: string;
};

function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function fingerprintOf(input: OrderInput, attendees: AttendeeInput[] | null): string {
  return sha256(
    JSON.stringify({
      eventId: input.eventId,
      ticketTypeId: input.ticketTypeId,
      quantity: input.quantity,
      attendees: attendees ?? null,
      source: input.source ?? "PURCHASE",
      inviteId: input.inviteId ?? null,
    })
  );
}

export function serializeOrder(order: OrderWithTickets) {
  return {
    id: order.id,
    userId: order.userId,
    eventId: order.eventId,
    ticketTypeId: order.ticketTypeId,
    status: order.status,
    source: order.source,
    quantity: order.quantity,
    totalAmount: order.totalAmount,
    paymentMethod: order.paymentMethod,
    expiresAt: order.expiresAt,
    refundAmount: order.refundAmount,
    refundedAt: order.refundedAt,
    refundReference: order.refundReference,
    refundNote: order.refundNote,
    refundApprovedBy: order.refundApprovedBy,
    failureCode: order.failureCode,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    tickets: order.tickets.map((ticket) => ({
      id: ticket.id,
      status: ticket.status,
      eventId: ticket.eventId,
      ticketTypeId: ticket.ticketTypeId,
      holderName: ticket.holderName,
      holderEmail: ticket.holderEmail,
      checkedInAt: ticket.checkedInAt,
      createdAt: ticket.createdAt,
    })),
  };
}

function isUniqueViolation(error: unknown): boolean {
  return (error as { code?: string } | null)?.code === "P2002";
}

function pickNumber(body: unknown, key: string): number | undefined {
  const record = body as Record<string, unknown> | null;
  const nested = record?.reservation as Record<string, unknown> | undefined;
  const value = record?.[key] ?? nested?.[key];
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function pickString(body: unknown, key: string): string | undefined {
  const record = body as Record<string, unknown> | null;
  const nested = record?.reservation as Record<string, unknown> | undefined;
  const value = record?.[key] ?? nested?.[key];
  return typeof value === "string" ? value : undefined;
}

const includeTickets = { tickets: true } as const;

export async function placeOrder(
  deps: Deps,
  user: CurrentUser,
  rawKey: string | undefined,
  input: OrderInput
): Promise<ServiceResult> {
  const key = rawKey?.trim();
  if (!key) {
    return {
      status: 400,
      body: { code: "IDEMPOTENCY_KEY_REQUIRED", message: "Idempotency-Key header is required" },
    };
  }

  const attendees = normalizeAttendees(input.attendees);
  if (attendees === "invalid") {
    return {
      status: 422,
      body: {
        code: "ATTENDEE_DETAILS_INVALID",
        message: "Each ticket holder needs a name of at most 120 characters",
      },
    };
  }
  if (attendees && attendees.length !== input.quantity) {
    return {
      status: 422,
      body: {
        code: "ATTENDEE_DETAILS_MISMATCH",
        message: "Attendee details must match the ticket quantity",
      },
    };
  }

  const fingerprint = fingerprintOf(input, attendees);
  const existing = await deps.prisma.idempotencyLog.findUnique({
    where: { userId_key: { userId: user.id, key } },
    include: { order: { include: includeTickets } },
  });
  if (existing) return replay(existing, fingerprint);

  let orderId: string;
  let operationId: string;
  try {
    const created = await deps.prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          userId: user.id,
          eventId: input.eventId,
          ticketTypeId: input.ticketTypeId,
          idempotencyKey: key,
          operationId: crypto.randomUUID(),
          quantity: input.quantity,
          status: "PENDING",
          source: input.source ?? "PURCHASE",
          inviteId: input.inviteId ?? null,
          paymentMethod: input.paymentMethod ?? null,
          attendees: attendees ?? undefined,
        },
      });
      await tx.idempotencyLog.create({
        data: { userId: user.id, key, fingerprint, orderId: order.id },
      });
      return order;
    });
    orderId = created.id;
    operationId = created.operationId;
  } catch (error) {
    if (isUniqueViolation(error)) {
      const raced = await deps.prisma.idempotencyLog.findUnique({
        where: { userId_key: { userId: user.id, key } },
        include: { order: { include: includeTickets } },
      });
      if (raced) return replay(raced, fingerprint);
    }
    throw error;
  }

  return continueOrder(deps, {
    orderId,
    operationId,
    userId: user.id,
    key,
    paymentMethod: input.paymentMethod,
    clientIp: input.clientIp,
  });
}

type ReplayLog = {
  fingerprint: string;
  status: string;
  orderId: string | null;
  responseStatus: number | null;
  responseBody: string | null;
  order: OrderWithTickets | null;
};

function replay(log: ReplayLog, fingerprint: string): ServiceResult {
  if (log.fingerprint !== fingerprint) {
    return {
      status: 409,
      body: {
        code: "IDEMPOTENCY_CONFLICT",
        message: "Idempotency key reused with a different payload",
      },
    };
  }

  if (log.status === "COMPLETED" && log.responseStatus !== null && log.responseBody) {
    return { status: log.responseStatus, body: JSON.parse(log.responseBody) };
  }

  if (log.order) {
    return {
      status: 202,
      body: { order: serializeOrder(log.order) },
      location: `/api/orders/${log.order.id}`,
    };
  }

  return { status: 202, body: { status: "PENDING" } };
}

export async function listOrders(deps: Deps, query: OrderListQuery) {
  const where: Prisma.OrderWhereInput = { eventId: query.eventId };
  if (query.status) where.status = query.status;
  if (query.source) where.source = query.source;
  if (query.q) {
    where.OR = [
      { id: { contains: query.q } },
      { user: { email: { contains: query.q, mode: "insensitive" } } },
      { user: { fullName: { contains: query.q, mode: "insensitive" } } },
    ];
  }

  const rows = await deps.prisma.order.findMany({
    where,
    include: {
      user: { select: { id: true, email: true, fullName: true } },
      tickets: { select: { id: true } },
      transactions: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { status: true, provider: true },
      },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: query.limit + 1,
    ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
  });

  const { items, nextCursor } = pageResult(rows, query.limit);
  return {
    orders: items.map((order) => ({
      id: order.id,
      attendee: order.user,
      status: order.status,
      source: order.source,
      quantity: order.quantity,
      totalAmount: order.totalAmount,
      failureCode: order.failureCode,
      paymentStatus: order.transactions[0]?.status ?? null,
      paymentProvider: order.transactions[0]?.provider ?? null,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      ticketsCount: order.tickets.length,
    })),
    nextCursor,
  };
}

export async function listMyOrders(deps: Deps, userId: string, query: { limit: number; cursor?: string }) {
  const rows = await deps.prisma.order.findMany({
    where: { userId },
    include: {
      tickets: { select: { id: true } },
      transactions: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { status: true, provider: true, checkoutUrl: true },
      },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: query.limit + 1,
    ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
  });

  const { items, nextCursor } = pageResult(rows, query.limit);
  return {
    orders: items.map((order) => ({
      id: order.id,
      eventId: order.eventId,
      ticketTypeId: order.ticketTypeId,
      status: order.status,
      source: order.source,
      quantity: order.quantity,
      totalAmount: order.totalAmount,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.transactions[0]?.status ?? null,
      checkoutUrl: order.transactions[0]?.checkoutUrl ?? null,
      expiresAt: order.expiresAt,
      refundAmount: order.refundAmount,
      failureCode: order.failureCode,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      ticketsCount: order.tickets.length,
    })),
    nextCursor,
  };
}

async function continueOrder(
  deps: Deps,
  ctx: {
    orderId: string;
    operationId: string;
    userId: string;
    key: string;
    paymentMethod?: PaymentProvider;
    clientIp?: string;
  }
): Promise<ServiceResult> {
  const order = await deps.prisma.order.findUniqueOrThrow({
    where: { id: ctx.orderId },
    include: includeTickets,
  });

  let reservation: { status: number; body: unknown };
  try {
    reservation = await deps.eventClient.createReservation({
      operationId: ctx.operationId,
      eventId: order.eventId,
      ticketTypeId: order.ticketTypeId,
      quantity: order.quantity,
    });
  } catch (error) {
    if (!(error instanceof InfraError)) throw error;
    const pending = await markPending(deps, ctx.orderId, "PENDING_RECONCILIATION");
    await setPending(deps, ctx.userId, ctx.key);
    return {
      status: 202,
      body: { order: serializeOrder(pending) },
      location: `/api/orders/${ctx.orderId}`,
    };
  }

  if (reservation.status >= 200 && reservation.status < 300) {
    try {
      const unitPrice =
        pickNumber(reservation.body, "unitPrice") ?? pickNumber(reservation.body, "price") ?? 0;
      const totalAmount = order.source === "INVITE" ? 0 : unitPrice * order.quantity;

      if (totalAmount > 0) {
        const provider = ctx.paymentMethod ?? (order.paymentMethod as PaymentProvider | null);
        if (!provider) throw new Error("PAYMENT_METHOD_REQUIRED");
        const { order: pending, payment } = await startPayment(
          deps,
          ctx.orderId,
          provider,
          totalAmount,
          ctx.clientIp ?? "127.0.0.1"
        );
        const body = { order: serializeOrder(pending), payment };
        await complete(deps, ctx.userId, ctx.key, 201, body);
        return { status: 201, body };
      }

      const confirmed = await issueTickets(deps, ctx.orderId, reservation.body);
      const body = { order: serializeOrder(confirmed) };
      await complete(deps, ctx.userId, ctx.key, 201, body);
      return { status: 201, body };
    } catch (error) {
      if (error instanceof InviteUnavailableError) {
        await markFailed(deps, ctx.orderId, error.code);
        try {
          const released = await deps.eventClient.releaseReservation(ctx.operationId);
          if (released.status < 300) {
            const body = { code: error.code, message: INVITE_MESSAGES[error.code] };
            await complete(deps, ctx.userId, ctx.key, 409, body);
            return { status: 409, body };
          }
        } catch {
          // Fall through to the reconciler, which retries compensation.
        }
        const compensating = await markPending(deps, ctx.orderId, "COMPENSATING");
        await setPending(deps, ctx.userId, ctx.key);
        return {
          status: 202,
          body: { order: serializeOrder(compensating) },
          location: `/api/orders/${ctx.orderId}`,
        };
      }

      await deps.prisma.order.updateMany({
        where: { id: ctx.orderId, status: { in: ["PENDING", "PENDING_RECONCILIATION"] } },
        data: { status: "COMPENSATING", failureCode: "TICKET_ISSUE_FAILED" },
      });
      try {
        const released = await deps.eventClient.releaseReservation(ctx.operationId);
        if (released.status < 300) {
          await markFailed(deps, ctx.orderId, "TICKET_ISSUE_FAILED");
          const body = {
            code: "TICKET_ISSUE_FAILED",
            message: "Ticket issuance failed; reservation was released",
          };
          await complete(deps, ctx.userId, ctx.key, 502, body);
          return { status: 502, body };
        }
      } catch {
        // The reconciler retries compensation until the reservation is released.
      }
      const compensating = await markPending(deps, ctx.orderId, "COMPENSATING");
      await setPending(deps, ctx.userId, ctx.key);
      return {
        status: 202,
        body: { order: serializeOrder(compensating) },
        location: `/api/orders/${ctx.orderId}`,
      };
    }
  }

  if (reservation.status >= 500) {
    const pending = await markPending(deps, ctx.orderId, "PENDING_RECONCILIATION");
    await setPending(deps, ctx.userId, ctx.key);
    return {
      status: 202,
      body: { order: serializeOrder(pending) },
      location: `/api/orders/${ctx.orderId}`,
    };
  }

  const code = pickString(reservation.body, "code") ?? "RESERVATION_REJECTED";
  const message = pickString(reservation.body, "message") ?? "Reservation was rejected";
  await markFailed(deps, ctx.orderId, code);
  const body = { code, message };
  await complete(deps, ctx.userId, ctx.key, reservation.status, body);
  return { status: reservation.status, body };
}

async function issueTickets(
  deps: Deps,
  orderId: string,
  reservationBody: unknown
): Promise<OrderWithTickets> {
  const unitPrice =
    pickNumber(reservationBody, "unitPrice") ?? pickNumber(reservationBody, "price") ?? 0;
  const order = await deps.prisma.order.findUniqueOrThrow({ where: { id: orderId } });
  const totalAmount = order.source === "INVITE" ? 0 : unitPrice * order.quantity;

  return deps.prisma.$transaction(async (tx) => {
    await tx.order.updateMany({
      where: { id: orderId, status: { not: "CONFIRMED" } },
      data: { totalAmount },
    });
    return issueTicketsInTx(tx, orderId, deps.now());
  });
}

async function markPending(deps: Deps, orderId: string, status: string): Promise<OrderWithTickets> {
  return deps.prisma.order.update({
    where: { id: orderId },
    data: { status, leaseUntil: null },
    include: includeTickets,
  });
}

async function markFailed(deps: Deps, orderId: string, code: string): Promise<OrderWithTickets> {
  return deps.prisma.order.update({
    where: { id: orderId },
    data: { status: "FAILED", failureCode: code, leaseUntil: null },
    include: includeTickets,
  });
}

async function setPending(deps: Deps, userId: string, key: string): Promise<void> {
  await deps.prisma.idempotencyLog.updateMany({
    where: { userId, key },
    data: { status: "PENDING" },
  });
}

async function complete(
  deps: Deps,
  userId: string,
  key: string,
  status: number,
  body: unknown
): Promise<void> {
  await deps.prisma.idempotencyLog.updateMany({
    where: { userId, key },
    data: {
      status: "COMPLETED",
      responseStatus: status,
      responseBody: JSON.stringify(body),
    },
  });
}

export async function reconcileOnce(deps: Deps, limit = 10): Promise<number> {
  const now = deps.now();
  // `PENDING` is included only after a grace window: an order still being
  // processed by its original request must not be reconciled concurrently.
  // Without this, an order stranded by a crash between order creation and the
  // reservation call would stay PENDING forever.
  const stalePendingBefore = new Date(now.getTime() - deps.reconcileLeaseMs);

  const candidates = await deps.prisma.order.findMany({
    where: {
      AND: [
        {
          OR: [
            { status: { in: ["PENDING_RECONCILIATION", "COMPENSATING"] } },
            { status: "PENDING", createdAt: { lt: stalePendingBefore } },
          ],
        },
        { OR: [{ leaseUntil: null }, { leaseUntil: { lt: now } }] },
      ],
    },
    orderBy: { createdAt: "asc" },
    take: limit,
  });

  let processed = 0;
  for (const candidate of candidates) {
    const claimed = await deps.prisma.order.updateMany({
      where: {
        id: candidate.id,
        status: candidate.status,
        OR: [{ leaseUntil: null }, { leaseUntil: { lt: now } }],
      },
      data: {
        leaseUntil: new Date(now.getTime() + deps.reconcileLeaseMs),
        attempts: { increment: 1 },
      },
    });
    if (claimed.count === 0) continue;

    processed++;
    try {
      await reconcileOrder(deps, candidate);
    } catch (error) {
      // Log the swallowed cause; a silent retry loop hid a stuck order before.
      console.warn(
        JSON.stringify({
          scope: "reconcile",
          orderId: candidate.id,
          error: error instanceof Error ? error.message : String(error),
        })
      );
      // The call has already returned/failed, so no work is in flight: release
      // the lease immediately instead of waiting 30s for the next recovery.
      await deps.prisma.order
        .updateMany({ where: { id: candidate.id }, data: { leaseUntil: null } })
        .catch(() => {});
    }
  }
  return processed;
}

async function reconcileOrder(
  deps: Deps,
  order: {
    id: string;
    userId: string;
    eventId: string;
    ticketTypeId: string;
    operationId: string;
    idempotencyKey: string;
    status: string;
    quantity: number;
    failureCode: string | null;
    source: string;
    paymentMethod: string | null;
  }
): Promise<void> {
  if (order.status === "COMPENSATING") {
    const released = await deps.eventClient.releaseReservation(order.operationId);
    // 404 means the reservation is already gone; that is the desired end state.
    if (released.status >= 300 && released.status !== 404) return;

    // Expiry/user cancellation already returned a 201 payment body, so only
    // settle the local status; rewriting the idempotency response would tell
    // the client a stale story.
    if (order.failureCode === "PAYMENT_EXPIRED" || order.failureCode === "USER_CANCELLED") {
      await deps.prisma.order.update({
        where: { id: order.id },
        data: { status: "CANCELLED", leaseUntil: null },
      });
      return;
    }

    await markFailed(deps, order.id, order.failureCode ?? "COMPENSATION_COMPLETE");
    await complete(deps, order.userId, order.idempotencyKey, 409, {
      code: order.failureCode ?? "ORDER_FAILED",
      message: "Order failed and the reservation was released",
    });
    return;
  }

  const reservation = await deps.eventClient.createReservation({
    operationId: order.operationId,
    eventId: order.eventId,
    ticketTypeId: order.ticketTypeId,
    quantity: order.quantity,
  });

  if (reservation.status >= 200 && reservation.status < 300) {
    try {
      const unitPrice =
        pickNumber(reservation.body, "unitPrice") ?? pickNumber(reservation.body, "price") ?? 0;
      const totalAmount = order.source === "INVITE" ? 0 : unitPrice * order.quantity;

      // A priced order interrupted before payment started must resume in the
      // payment window, never the immediate-confirm path.
      if (totalAmount > 0) {
        const provider = order.paymentMethod as PaymentProvider | null;
        if (!provider) throw new Error("PAYMENT_METHOD_REQUIRED");
        const { order: pending, payment } = await startPayment(
          deps,
          order.id,
          provider,
          totalAmount,
          "127.0.0.1"
        );
        await complete(deps, order.userId, order.idempotencyKey, 201, {
          order: serializeOrder(pending),
          payment,
        });
        return;
      }

      const confirmed = await issueTickets(deps, order.id, reservation.body);
      await complete(deps, order.userId, order.idempotencyKey, 201, {
        order: serializeOrder(confirmed),
      });
    } catch (error) {
      // The invite expired/ran out between reservation retries. Without this
      // branch the reconciler retries forever and the held seats never release.
      if (error instanceof InviteUnavailableError) {
        await markFailed(deps, order.id, error.code);
        await deps.eventClient.releaseReservation(order.operationId).catch(() => {});
        await complete(deps, order.userId, order.idempotencyKey, 409, {
          code: error.code,
          message: INVITE_MESSAGES[error.code],
        });
        return;
      }
      throw error;
    }
    return;
  }

  if (reservation.status >= 400 && reservation.status < 500) {
    const code = pickString(reservation.body, "code") ?? "RESERVATION_REJECTED";
    const message = pickString(reservation.body, "message") ?? "Reservation was rejected";
    await markFailed(deps, order.id, code);
    await complete(deps, order.userId, order.idempotencyKey, reservation.status, { code, message });
  }
}
