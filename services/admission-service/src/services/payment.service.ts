import crypto from "node:crypto";
import { Prisma, type PaymentTransaction } from "@prisma/client";
import type { Deps } from "../deps";
import { InfraError } from "../lib/resilient-fetch";
import type { ServiceResult } from "../lib/result";
import type { NormalizedIpn, PaymentProvider, RefundResult } from "./payment-gateway";
import { normalizeAttendees } from "./attendees";
import { issueTicketsInTx, type OrderWithTickets } from "./ticket-issuer";

type TransactionRow = PaymentTransaction;

export type PaymentView = {
  transactionId: string;
  provider: PaymentProvider;
  amount: number;
  status: string;
  checkoutUrl: string | null;
  expiresAt: Date | null;
};

const SETTLED_TRANSACTION_STATUSES = new Set([
  "PAID",
  "REFUNDED",
  "REFUND_PENDING",
  "REFUND_PROCESSING",
  "REFUND_FAILED",
]);

export function serializePayment(
  transaction: TransactionRow,
  expiresAt: Date | null
): PaymentView {
  return {
    transactionId: transaction.id,
    provider: transaction.provider as PaymentProvider,
    amount: transaction.amount,
    status: transaction.status,
    // A declined attempt can be retried inside the 15-minute hold.
    checkoutUrl:
      transaction.status === "PENDING" || transaction.status === "FAILED"
        ? transaction.checkoutUrl
        : null,
    expiresAt,
  };
}

export function serializeTransaction(transaction: TransactionRow) {
  return {
    id: transaction.id,
    provider: transaction.provider,
    gatewayTxnId: transaction.gatewayTxnId,
    providerRequestId: transaction.providerRequestId,
    amount: transaction.amount,
    status: transaction.status,
    paidAt: transaction.paidAt,
    refundedAt: transaction.refundedAt,
    refundAmount: transaction.refundAmount,
    providerRefundId: transaction.providerRefundId,
    failureReason: transaction.failureReason,
    createdAt: transaction.createdAt,
  };
}

export function refundPercentFor(eventStart: Date, now: Date): 100 | 50 | 0 {
  const days = (eventStart.getTime() - now.getTime()) / 86_400_000;
  if (days >= 7) return 100;
  if (days >= 3) return 50;
  return 0;
}

/**
 * Move a successfully reserved order into its payment window. The provider
 * checkout is created before the DB transaction: a failed DB write leaves only
 * an unpaid provider session, never a paid order without tickets.
 */
export async function startPayment(
  deps: Deps,
  orderId: string,
  provider: PaymentProvider,
  totalAmount: number,
  clientIp: string
): Promise<{ order: OrderWithTickets; payment: PaymentView }> {
  const gateway = deps.payments[provider];
  if (!gateway) throw new Error("PAYMENT_PROVIDER_NOT_CONFIGURED");

  const now = deps.now();
  const expiresAt = new Date(now.getTime() + deps.paymentTtlMs);
  const existing = await deps.prisma.order.findUniqueOrThrow({
    where: { id: orderId },
    include: { tickets: true },
  });

  if (existing.status === "PENDING_PAYMENT") {
    const pending = await deps.prisma.paymentTransaction.findFirst({
      where: { orderId, status: "PENDING" },
      orderBy: { createdAt: "desc" },
    });
    if (pending) {
      return { order: existing, payment: serializePayment(pending, existing.expiresAt) };
    }
  }
  if (existing.status !== "PENDING" && existing.status !== "PENDING_RECONCILIATION") {
    throw new Error("ORDER_NOT_PAYABLE");
  }

  const parsedAttendees = normalizeAttendees(existing.attendees);
  const attendees = parsedAttendees === "invalid" ? null : parsedAttendees;

  // PayOS requires a numeric orderCode; other providers accept alphanumeric
  // references. A time-based number stays below Number.MAX_SAFE_INTEGER.
  const transactionId =
    provider === "PAYOS"
      ? String(Date.now() * 1000 + crypto.randomInt(0, 1000))
      : crypto.randomBytes(16).toString("hex");
  const checkout = await gateway.createCheckout({
    transactionId,
    provider,
    amount: totalAmount,
    description: `Thanh toan don hang ${orderId}`,
    expiresAt,
    clientIp,
  });

  return deps.prisma.$transaction(async (tx) => {
    const claimed = await tx.order.updateMany({
      where: { id: orderId, status: { in: ["PENDING", "PENDING_RECONCILIATION"] } },
      data: { status: "PENDING_PAYMENT", totalAmount, paymentMethod: provider, expiresAt, leaseUntil: null },
    });
    if (claimed.count === 0) {
      const current = await tx.order.findUniqueOrThrow({
        where: { id: orderId },
        include: { tickets: true },
      });
      if (current.status !== "PENDING_PAYMENT") throw new Error("ORDER_NOT_PAYABLE");
      const pending = await tx.paymentTransaction.findFirst({
        where: { orderId, status: "PENDING" },
        orderBy: { createdAt: "desc" },
      });
      if (!pending) throw new Error("PAYMENT_NOT_CREATED");
      return { order: current, payment: serializePayment(pending, current.expiresAt) };
    }

    const existingTickets = await tx.ticket.count({
      where: { orderId, status: { not: "CANCELLED" } },
    });
    for (let index = existingTickets; index < existing.quantity; index++) {
      const holder = attendees?.[index];
      await tx.ticket.create({
        data: {
          orderId,
          userId: existing.userId,
          eventId: existing.eventId,
          ticketTypeId: existing.ticketTypeId,
          status: "PENDING_PAYMENT",
          qrSecret: crypto.randomBytes(20).toString("hex"),
          holderName: holder?.name ?? null,
          holderEmail: holder?.email ?? null,
        },
      });
    }

    const transaction = await tx.paymentTransaction.create({
      data: {
        id: transactionId,
        orderId,
        provider,
        amount: totalAmount,
        status: "PENDING",
        checkoutUrl: checkout.checkoutUrl,
        providerRequestId: checkout.providerRequestId ?? null,
        providerCreateDate: checkout.providerCreateDate ?? null,
      },
    });

    return {
      order: await tx.order.findUniqueOrThrow({
        where: { id: orderId },
        include: { tickets: true },
      }),
      payment: serializePayment(transaction, expiresAt),
    };
  });
}

/** Applies one provider callback. Duplicate success callbacks are no-ops. */
export async function handleIpn(deps: Deps, ipn: NormalizedIpn): Promise<ServiceResult> {
  const transaction = await deps.prisma.paymentTransaction.findUnique({
    where: { id: ipn.transactionId },
  });
  if (!transaction) {
    return {
      status: 404,
      body: { code: "PAYMENT_NOT_FOUND", message: "Payment transaction was not found" },
    };
  }
  if (transaction.provider !== ipn.provider) {
    return {
      status: 409,
      body: { code: "PROVIDER_MISMATCH", message: "Payment provider does not match" },
    };
  }
  if (
    transaction.providerRequestId &&
    ipn.providerRequestId &&
    transaction.providerRequestId !== ipn.providerRequestId
  ) {
    return {
      status: 409,
      body: { code: "PAYMENT_REQUEST_MISMATCH", message: "Payment request does not match" },
    };
  }
  if (Math.abs(transaction.amount - ipn.amount) > 0.01) {
    return {
      status: 409,
      body: { code: "AMOUNT_MISMATCH", message: "Payment amount does not match the order" },
    };
  }
  // A settled transaction must not be reopened by a provider retry.
  if (SETTLED_TRANSACTION_STATUSES.has(transaction.status)) {
    return { status: 200, body: { received: true } };
  }
  if (ipn.status === "PENDING") {
    return { status: 200, body: { received: true } };
  }

  if (ipn.status === "FAILED") {
    await deps.prisma.paymentTransaction.updateMany({
      where: { id: transaction.id, status: "PENDING" },
      data: {
        status: "FAILED",
        gatewayTxnId: ipn.providerTxnId || null,
        providerResultCode: ipn.resultCode,
        providerPayload: ipn.raw as Prisma.InputJsonValue,
        failureReason: `PROVIDER_DECLINED:${ipn.resultCode}`,
      },
    });
    return { status: 200, body: { received: true } };
  }

  try {
    await deps.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUniqueOrThrow({ where: { id: transaction.orderId } });
      // A refunded order must stay closed even if a stale success callback
      // arrives after the refund.
      if (order.status === "REFUNDED" || order.status === "REFUND_PENDING") return;

      const claimed = await tx.order.updateMany({
        where: { id: order.id, status: "PENDING_PAYMENT" },
        data: { status: "CONFIRMED", failureCode: null, expiresAt: null, leaseUntil: null },
      });
      await tx.paymentTransaction.update({
        where: { id: transaction.id },
        data: {
          status: "PAID",
          gatewayTxnId: ipn.providerTxnId || transaction.gatewayTxnId,
          providerResultCode: ipn.resultCode,
          providerPayload: ipn.raw as Prisma.InputJsonValue,
          paidAt: deps.now(),
          failureReason: null,
        },
      });

      if (claimed.count === 0) {
        const current = await tx.order.findUniqueOrThrow({ where: { id: order.id } });
        if (current.status === "CONFIRMED" || current.status === "PENDING_RECONCILIATION") {
          await issueTicketsInTx(tx, current.id, deps.now());
          return;
        }
        // Money arrived after cancel/refund/expiry: keep the order closed but
        // leave an auditable PAID row for organizer reconciliation.
        await tx.order.update({
          where: { id: current.id },
          data: { failureCode: "PAYMENT_AFTER_CLOSE" },
        });
        return;
      }

      await issueTicketsInTx(tx, order.id, deps.now());
    });
  } catch (error) {
    if ((error as { code?: string } | null)?.code === "P2002") {
      // Another callback already stored this gateway transaction id.
      return { status: 200, body: { received: true } };
    }
    throw error;
  }

  return { status: 200, body: { received: true } };
}

/** Called from the 5s admission tick; also safe to call directly in tests. */
export async function expirePendingPayments(deps: Deps, limit = 20): Promise<number> {
  const now = deps.now();
  const candidates = await deps.prisma.order.findMany({
    where: {
      status: "PENDING_PAYMENT",
      expiresAt: { lte: now },
      OR: [{ leaseUntil: null }, { leaseUntil: { lt: now } }],
    },
    orderBy: { expiresAt: "asc" },
    take: limit,
  });

  const deferExpiry = (orderId: string, ms: number) =>
    deps.prisma.order.updateMany({
      where: { id: orderId, status: "PENDING_PAYMENT" },
      data: { leaseUntil: new Date(now.getTime() + ms) },
    });

  let expired = 0;
  for (const order of candidates) {
    const pending = await deps.prisma.paymentTransaction.findFirst({
      where: { orderId: order.id, status: "PENDING" },
      orderBy: { createdAt: "desc" },
    });

    if (pending) {
      const gateway = deps.payments[pending.provider as PaymentProvider];
      if (gateway) {
        let queried;
        try {
          queried = await gateway.query({
            transactionId: pending.id,
            providerCreateDate: pending.providerCreateDate ?? undefined,
          });
        } catch {
          // Provider unreachable: never cancel an order that may be paid. Back
          // off so a down provider is not hit every 5 seconds.
          await deferExpiry(order.id, 30_000);
          continue;
        }
        if (queried.status === "PENDING") {
          await deferExpiry(order.id, 60_000);
          continue;
        }
        if (queried.status === "PAID") {
          const confirmed = await handleIpn(deps, {
            transactionId: pending.id,
            provider: pending.provider as PaymentProvider,
            status: "SUCCESS",
            amount: pending.amount,
            providerTxnId: queried.providerTxnId ?? pending.gatewayTxnId ?? "",
            resultCode: "QUERY",
            raw: queried.raw ?? {},
          });
          // Amount mismatch or another conflict: keep the order for a human.
          if (confirmed.status >= 300) await deferExpiry(order.id, 300_000);
          continue;
        }
      }
    }

    // Claim directly into COMPENSATING: if this process dies before the
    // release, the reconciler still retries it. A CANCELLED row would hide the
    // held seats from every recovery path.
    const claimed = await deps.prisma.order.updateMany({
      where: { id: order.id, status: "PENDING_PAYMENT", expiresAt: { lte: now } },
      data: {
        status: "COMPENSATING",
        failureCode: "PAYMENT_EXPIRED",
        cancelReason: "PAYMENT_EXPIRED",
        leaseUntil: null,
      },
    });
    if (claimed.count === 0) continue;

    await deps.prisma.ticket.updateMany({
      where: { orderId: order.id, status: { in: ["PENDING_PAYMENT", "PAID"] } },
      data: { status: "CANCELLED" },
    });
    await deps.prisma.paymentTransaction.updateMany({
      where: { orderId: order.id, status: "PENDING" },
      data: { status: "CANCELLED", failureReason: "PAYMENT_EXPIRED" },
    });

    const released = await releaseReservationSafely(deps, order.operationId);
    if (!released) continue; // still COMPENSATING; the reconciler retries

    await deps.prisma.order.updateMany({
      where: { id: order.id, status: "COMPENSATING" },
      data: { status: "CANCELLED" },
    });
    expired++;
  }
  return expired;
}

async function loadEventStart(deps: Deps, eventId: string): Promise<Date | null> {
  try {
    const response = await deps.eventClient.getEvent(eventId);
    if (response.status !== 200) return null;
    const event = (response.body as { event?: { startTime?: unknown } } | null)?.event;
    if (!event?.startTime) return null;
    const start = new Date(String(event.startTime));
    return Number.isNaN(start.getTime()) ? null : start;
  } catch (error) {
    if (error instanceof InfraError) return null;
    throw error;
  }
}

export async function quoteRefund(deps: Deps, orderId: string): Promise<ServiceResult> {
  const order = await deps.prisma.order.findUnique({
    where: { id: orderId },
    include: { tickets: { select: { status: true } } },
  });
  if (!order) {
    return { status: 404, body: { code: "ORDER_NOT_FOUND", message: "Order was not found" } };
  }
  if (order.status !== "CONFIRMED") {
    return {
      status: 409,
      body: { code: "ORDER_NOT_REFUNDABLE", message: "Order is not confirmed" },
    };
  }
  if (order.tickets.some((ticket) => ticket.status === "CHECKED_IN")) {
    return {
      status: 409,
      body: {
        code: "TICKET_ALREADY_USED",
        message: "Order has a checked-in ticket and cannot be cancelled",
      },
    };
  }

  const eventStart = await loadEventStart(deps, order.eventId);
  if (!eventStart) {
    return {
      status: 503,
      body: { code: "EVENT_UNAVAILABLE", message: "Event start time is unavailable" },
    };
  }

  const percent = refundPercentFor(eventStart, deps.now());
  const amount = Math.round((order.totalAmount * percent) / 100);
  return {
    status: 200,
    body: {
      refund: {
        refundable: true,
        percent,
        amount,
        eventStartTime: eventStart.toISOString(),
        policy: [
          { minDays: 7, percent: 100 },
          { minDays: 3, percent: 50 },
          { minDays: 0, percent: 0 },
        ],
      },
    },
  };
}

async function cancelLocalTickets(
  tx: Prisma.TransactionClient,
  orderId: string
): Promise<void> {
  await tx.ticket.updateMany({
    where: { orderId, status: { in: ["PENDING_PAYMENT", "PAID"] } },
    data: { status: "CANCELLED" },
  });
}

async function releaseReservationSafely(deps: Deps, operationId: string): Promise<boolean> {
  try {
    const released = await deps.eventClient.releaseReservation(operationId);
    return released.status < 300 || released.status === 404;
  } catch {
    return false;
  }
}

export async function cancelOrder(
  deps: Deps,
  orderId: string,
  reason: string | undefined
): Promise<ServiceResult> {
  const order = await deps.prisma.order.findUnique({
    where: { id: orderId },
    include: { tickets: { select: { status: true } }, transactions: { orderBy: { createdAt: "desc" } } },
  });
  if (!order) {
    return { status: 404, body: { code: "ORDER_NOT_FOUND", message: "Order was not found" } };
  }

  if (order.status === "PENDING" || order.status === "PENDING_PAYMENT") {
    // The provider link must be cancelled before we release seats, otherwise a
    // buyer can still pay a cancelled order. When the provider has no cancel
    // API, query it: PAID confirms, PENDING blocks.
    const pendingTransaction = await deps.prisma.paymentTransaction.findFirst({
      where: { orderId: order.id, status: "PENDING" },
      orderBy: { createdAt: "desc" },
    });
    if (pendingTransaction) {
      const gateway = deps.payments[pendingTransaction.provider as PaymentProvider];
      if (gateway) {
        if (gateway.cancel) {
          const cancelled = await gateway.cancel({
            transactionId: pendingTransaction.id,
            reason: reason ?? "USER_CANCELLED",
          });
          if (!cancelled.ok) {
            return {
              status: 409,
              body: {
                code: "PAYMENT_IN_PROGRESS",
                message: "The payment link is already paid or cannot be cancelled",
              },
            };
          }
        } else {
          let queried;
          try {
            queried = await gateway.query({
              transactionId: pendingTransaction.id,
              providerCreateDate: pendingTransaction.providerCreateDate ?? undefined,
            });
          } catch {
            return {
              status: 503,
              body: {
                code: "PAYMENT_PROVIDER_UNAVAILABLE",
                message: "Could not verify the payment state; try again",
              },
            };
          }
          if (queried.status === "PAID") {
            await handleIpn(deps, {
              transactionId: pendingTransaction.id,
              provider: pendingTransaction.provider as PaymentProvider,
              status: "SUCCESS",
              amount: pendingTransaction.amount,
              providerTxnId: queried.providerTxnId ?? pendingTransaction.gatewayTxnId ?? "",
              resultCode: "QUERY",
              raw: queried.raw ?? {},
            });
            return {
              status: 409,
              body: { code: "ORDER_ALREADY_PAID", message: "Payment has already been received" },
            };
          }
          if (queried.status === "PENDING") {
            return {
              status: 409,
              body: {
                code: "PAYMENT_IN_PROGRESS",
                message: "A payment is still processing; try again in a moment",
              },
            };
          }
        }
      }
    }

    const claimed = await deps.prisma.$transaction(async (tx) => {
      // COMPENSATING first: a crash before the release must leave a row the
      // reconciler retries. CANCELLED would strand the reservation.
      const updated = await tx.order.updateMany({
        where: { id: order.id, status: { in: ["PENDING", "PENDING_PAYMENT"] } },
        data: {
          status: "COMPENSATING",
          failureCode: "USER_CANCELLED",
          cancelReason: reason ?? "USER_CANCELLED",
          leaseUntil: null,
        },
      });
      if (updated.count === 0) return false;
      await cancelLocalTickets(tx, order.id);
      await tx.paymentTransaction.updateMany({
        where: { orderId: order.id, status: "PENDING" },
        data: { status: "CANCELLED", failureReason: "USER_CANCELLED" },
      });
      return true;
    });
    if (!claimed) {
      return {
        status: 409,
        body: { code: "ORDER_NOT_CANCELLABLE", message: "Order can no longer be cancelled" },
      };
    }

    const released = await releaseReservationSafely(deps, order.operationId);
    if (released) {
      await deps.prisma.order.updateMany({
        where: { id: order.id, status: "COMPENSATING" },
        data: { status: "CANCELLED" },
      });
    }

    const cancelled = await deps.prisma.order.findUniqueOrThrow({
      where: { id: order.id },
      include: { tickets: true },
    });
    return {
      status: 200,
      body: {
        order: cancelled,
        refund: { refundable: true, percent: 0, amount: 0, pending: false },
      },
    };
  }

  if (order.status !== "CONFIRMED") {
    return {
      status: 409,
      body: { code: "ORDER_NOT_CANCELLABLE", message: "Order is not cancellable" },
    };
  }
  if (order.tickets.some((ticket) => ticket.status === "CHECKED_IN")) {
    return {
      status: 409,
      body: {
        code: "TICKET_ALREADY_USED",
        message: "Order has a checked-in ticket and cannot be cancelled",
      },
    };
  }

  const quote = await quoteRefund(deps, order.id);
  if (quote.status !== 200) return quote;
  const refund = (quote.body as { refund: { percent: number; amount: number } }).refund;

  const paidTransaction = order.transactions.find((tx) => tx.status === "PAID");
  // Orders confirmed before the payment feature have no transaction to refund.
  // Claiming "REFUNDED" for them would tell the customer the money is back.
  if (refund.amount > 0 && !paidTransaction) {
    return {
      status: 409,
      body: {
        code: "REFUND_REQUIRES_MANUAL_REVIEW",
        message: "Order has no online payment to refund; contact the organizer",
      },
    };
  }
  const gateway = paidTransaction
    ? deps.payments[paidTransaction.provider as PaymentProvider]
    : undefined;
  const manualRefund = gateway?.refundMode === "manual";
  if (paidTransaction && !gateway) {
    return {
      status: 503,
      body: {
        code: "PAYMENT_PROVIDER_UNAVAILABLE",
        message: "The payment provider for this order is not configured",
      },
    };
  }
  if (paidTransaction && !manualRefund && !paidTransaction.gatewayTxnId) {
    return {
      status: 409,
      body: {
        code: "PAYMENT_REFERENCE_MISSING",
        message: "The provider transaction reference is missing",
      },
    };
  }

  // Release before touching local state: if Event is down the order stays
  // confirmed and the customer can retry without a half-cancelled order.
  const released = await releaseReservationSafely(deps, order.operationId);
  if (!released) {
    return {
      status: 503,
      body: {
        code: "RESERVATION_RELEASE_FAILED",
        message: "Could not release the reservation; try again",
      },
    };
  }

  // The order claim is the lock: two concurrent cancels must not both reach the
  // provider refund below.
  const claimed = await deps.prisma.$transaction(async (tx) => {
    const updated = await tx.order.updateMany({
      where: { id: order.id, status: "CONFIRMED" },
      data: {
        status: "REFUND_PENDING",
        refundAmount: refund.amount,
        cancelReason: reason ?? "USER_CANCELLED",
        leaseUntil: null,
      },
    });
    if (updated.count === 0) return false;
    await cancelLocalTickets(tx, order.id);
    if (paidTransaction) {
      await tx.paymentTransaction.updateMany({
        where: { id: paidTransaction.id, status: "PAID" },
        data: { status: "REFUND_PENDING" },
      });
    }
    return true;
  });
  if (!claimed) {
    return {
      status: 409,
      body: { code: "ORDER_NOT_CANCELLABLE", message: "Order can no longer be cancelled" },
    };
  }

  let refundOk = refund.amount <= 0;
  let refundPending = manualRefund && refund.amount > 0;
  let providerRefundId: string | undefined;
  let failureReason: string | undefined =
    manualRefund && refund.amount > 0 ? "MANUAL_REFUND_REQUIRED" : undefined;
  if (!manualRefund && paidTransaction && gateway && refund.amount > 0) {
    try {
      const result = await gateway.refund({
        transactionId: paidTransaction.id,
        providerTxnId: paidTransaction.gatewayTxnId ?? "",
        providerCreateDate: paidTransaction.providerCreateDate ?? "",
        transactionAmount: paidTransaction.amount,
        amount: refund.amount,
        description: `Hoan tien don hang ${order.id}`,
        requestId: crypto.randomBytes(16).toString("hex"),
      });
      refundOk = result.ok;
      refundPending = result.pending === true;
      providerRefundId = result.providerRefundId;
      failureReason = result.reason;
    } catch (error) {
      refundOk = false;
      failureReason = error instanceof Error ? error.message : "REFUND_FAILED";
    }
  }

  if (refundOk) {
    await deps.prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: "REFUNDED",
          refundedAt: deps.now(),
          refundAmount: refund.amount,
        },
      });
      if (paidTransaction) {
        await tx.paymentTransaction.update({
          where: { id: paidTransaction.id },
          data: {
            status: "REFUNDED",
            refundedAt: deps.now(),
            refundAmount: refund.amount,
            providerRefundId,
            failureReason: null,
          },
        });
      }
    });
  } else if (paidTransaction) {
    await deps.prisma.paymentTransaction.update({
      where: { id: paidTransaction.id },
      data: {
        status: manualRefund
          ? "REFUND_PENDING"
          : refundPending
            ? "REFUND_PROCESSING"
            : "REFUND_FAILED",
        failureReason: failureReason ?? "REFUND_FAILED",
      },
    });
  }

  const updated = await deps.prisma.order.findUniqueOrThrow({
    where: { id: order.id },
    include: { tickets: true },
  });
  return {
    status: 200,
    body: {
      order: updated,
      refund: {
        refundable: true,
        percent: refund.percent,
        amount: refund.amount,
        pending: !refundOk,
      },
    },
  };
}

export type ApproveRefundInput = {
  reference?: string;
  note?: string;
  approvedBy?: string;
};

export async function approveRefund(
  deps: Deps,
  orderId: string,
  input: ApproveRefundInput = {}
): Promise<ServiceResult> {
  const reference = input.reference?.trim() ?? "";
  const note = input.note?.trim() ?? "";
  const approvedBy = input.approvedBy?.trim() || "system";
  const order = await deps.prisma.order.findUnique({
    where: { id: orderId },
    include: {
      tickets: { select: { status: true } },
      transactions: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!order) {
    return { status: 404, body: { code: "ORDER_NOT_FOUND", message: "Order was not found" } };
  }
  if (order.status !== "REFUND_PENDING") {
    return {
      status: 409,
      body: { code: "ORDER_NOT_REFUND_PENDING", message: "Order has no pending refund" },
    };
  }

  const transaction = order.transactions.find(
    (tx) => tx.status === "REFUND_FAILED" || tx.status === "REFUND_PENDING"
  );
  const processing = order.transactions.find((tx) => tx.status === "REFUND_PROCESSING");
  const amount = order.refundAmount ?? 0;

  if (!transaction && processing) {
    return {
      status: 409,
      body: { code: "REFUND_IN_PROGRESS", message: "Refund is still processing at the provider" },
    };
  }
  if (amount > 0 && !transaction) {
    const alreadyRefunded = order.transactions.find((tx) => tx.status === "REFUNDED");
    if (alreadyRefunded) {
      // The provider refund completed but the order write failed before.
      const updated = await deps.prisma.order.update({
        where: { id: order.id },
        data: {
          status: "REFUNDED",
          refundedAt: deps.now(),
          refundAmount: amount,
          refundReference: reference || null,
          refundNote: note || null,
          refundApprovedBy: approvedBy,
          leaseUntil: null,
        },
        include: { tickets: true },
      });
      return { status: 200, body: { order: updated } };
    }
    return {
      status: 409,
      body: {
        code: "REFUND_REQUIRES_MANUAL_REVIEW",
        message: "Order has no online payment to refund; contact the organizer",
      },
    };
  }

  const gateway = transaction
    ? deps.payments[transaction.provider as PaymentProvider]
    : undefined;
  const manualRefund = gateway?.refundMode === "manual";
  if (manualRefund && transaction && amount > 0 && !reference) {
    return {
      status: 422,
      body: {
        code: "REFUND_REFERENCE_REQUIRED",
        message: "A bank-transfer reference is required for a manual refund",
      },
    };
  }
  if (transaction && !gateway) {
    return {
      status: 503,
      body: {
        code: "PAYMENT_PROVIDER_UNAVAILABLE",
        message: "The payment provider for this order is not configured",
      },
    };
  }
  if (transaction && !manualRefund && amount > 0 && !transaction.gatewayTxnId) {
    return {
      status: 409,
      body: {
        code: "PAYMENT_REFERENCE_MISSING",
        message: "The provider transaction reference is missing",
      },
    };
  }

  // A lease is the lock: a second approval arriving while the provider call is
  // in flight must not refund again. A crash lets the lease expire, so a later
  // retry can recover.
  const now = deps.now();
  const claimed = await deps.prisma.order.updateMany({
    where: {
      id: order.id,
      status: "REFUND_PENDING",
      OR: [{ leaseUntil: null }, { leaseUntil: { lt: now } }],
    },
    data: { leaseUntil: new Date(now.getTime() + deps.reconcileLeaseMs) },
  });
  if (claimed.count === 0) {
    return {
      status: 409,
      body: { code: "REFUND_IN_PROGRESS", message: "Refund is already being processed" },
    };
  }

  if (manualRefund && transaction && amount > 0) {
    // Bank-transfer provider: the organizer has already sent the money and is
    // confirming it. This is the only refund path for PayOS.
    await deps.prisma.$transaction(async (tx) => {
      await tx.paymentTransaction.update({
        where: { id: transaction.id },
        data: {
          status: "REFUNDED",
          refundedAt: deps.now(),
          refundAmount: amount,
          failureReason: "MANUAL_REFUND_CONFIRMED",
        },
      });
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: "REFUNDED",
          refundedAt: deps.now(),
          refundAmount: amount,
          refundReference: reference,
          refundNote: note || null,
          refundApprovedBy: approvedBy,
          leaseUntil: null,
        },
      });
    });
    const updated = await deps.prisma.order.findUniqueOrThrow({
      where: { id: order.id },
      include: { tickets: true },
    });
    return { status: 200, body: { order: updated } };
  }

  if (!manualRefund && transaction && gateway && amount > 0) {
    let result: RefundResult;
    try {
      result = await gateway.refund({
        transactionId: transaction.id,
        providerTxnId: transaction.gatewayTxnId ?? "",
        providerCreateDate: transaction.providerCreateDate ?? "",
        transactionAmount: transaction.amount,
        amount,
        description: `Hoan tien don hang ${order.id}`,
        requestId: crypto.randomBytes(16).toString("hex"),
      });
    } catch (error) {
      result = {
        ok: false as const,
        reason: error instanceof Error ? error.message : "REFUND_FAILED",
      };
    }
    if (!result.ok) {
      await deps.prisma.$transaction(async (tx) => {
        await tx.paymentTransaction.update({
          where: { id: transaction.id },
          data: {
            status: result.pending ? "REFUND_PROCESSING" : "REFUND_FAILED",
            failureReason: result.reason ?? "REFUND_FAILED",
          },
        });
        await tx.order.updateMany({
          where: { id: order.id, status: "REFUND_PENDING" },
          data: { leaseUntil: null },
        });
      });
      if (result.pending) {
        const updated = await deps.prisma.order.findUniqueOrThrow({
          where: { id: order.id },
          include: { tickets: true },
        });
        return { status: 202, body: { order: updated } };
      }
      return {
        status: 502,
        body: { code: "REFUND_FAILED", message: "Provider refund failed again" },
      };
    }
    await deps.prisma.$transaction(async (tx) => {
      await tx.paymentTransaction.update({
        where: { id: transaction.id },
        data: {
          status: "REFUNDED",
          refundedAt: deps.now(),
          refundAmount: amount,
          providerRefundId: result.providerRefundId,
          failureReason: null,
        },
      });
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: "REFUNDED",
          refundedAt: deps.now(),
          refundAmount: amount,
          refundReference: reference || null,
          refundNote: note || null,
          refundApprovedBy: approvedBy,
          leaseUntil: null,
        },
      });
    });
  } else {
    await deps.prisma.$transaction(async (tx) => {
      if (transaction) {
        await tx.paymentTransaction.update({
          where: { id: transaction.id },
          data: { status: "REFUNDED", refundedAt: deps.now(), refundAmount: amount },
        });
      }
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: "REFUNDED",
          refundedAt: deps.now(),
          refundAmount: amount,
          refundReference: reference || null,
          refundNote: note || null,
          refundApprovedBy: approvedBy,
          leaseUntil: null,
        },
      });
    });
  }

  const updated = await deps.prisma.order.findUniqueOrThrow({
    where: { id: order.id },
    include: { tickets: true },
  });
  return { status: 200, body: { order: updated } };
}
