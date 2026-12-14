import crypto from "node:crypto";
import type { Prisma } from "@prisma/client";
import { normalizeAttendees } from "./attendees";

export class InviteUnavailableError extends Error {
  constructor(readonly code: "INVITE_EXHAUSTED" | "INVITE_REVOKED" | "INVITE_EXPIRED") {
    super(code);
    this.name = "InviteUnavailableError";
  }
}

export const INVITE_MESSAGES = {
  INVITE_EXHAUSTED: "Invite has no uses left",
  INVITE_REVOKED: "Invite was revoked",
  INVITE_EXPIRED: "Invite has expired",
} as const;

export type OrderWithTickets = Prisma.OrderGetPayload<{ include: { tickets: true } }>;

/**
 * Idempotent ticket materializer shared by the order saga and the payment IPN.
 * It claims the order once, promotes existing PENDING_PAYMENT tickets and
 * creates only the missing units; a second call cannot mint a second set.
 */
export async function issueTicketsInTx(
  tx: Prisma.TransactionClient,
  orderId: string,
  now: Date
): Promise<OrderWithTickets> {
  const order = await tx.order.findUniqueOrThrow({ where: { id: orderId } });
  if (order.status === "CONFIRMED") {
    // A previous confirmation may have stopped between the order claim and the
    // ticket promotion; make that step idempotent on replay.
    await tx.ticket.updateMany({
      where: { orderId, status: "PENDING_PAYMENT" },
      data: { status: "PAID" },
    });
    return tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { tickets: true } });
  }

  const claimed = await tx.order.updateMany({
    where: {
      id: orderId,
      status: { in: ["PENDING", "PENDING_RECONCILIATION", "PENDING_PAYMENT"] },
    },
    data: {
      status: "CONFIRMED",
      failureCode: null,
      leaseUntil: null,
      expiresAt: null,
    },
  });

  if (claimed.count === 0) {
    const current = await tx.order.findUniqueOrThrow({
      where: { id: orderId },
      include: { tickets: true },
    });
    if (current.status === "CONFIRMED") return current;
    throw new Error("ORDER_NOT_CONFIRMABLE");
  }

  // Reconcile a seed/partial order without minting a second ticket set: count
  // usable tickets that already exist, promote pending payment, create only
  // the missing units.
  const existingTickets = await tx.ticket.findMany({
    where: { orderId: order.id },
    orderBy: { createdAt: "asc" },
  });
  const usable = existingTickets.filter((ticket) => ticket.status !== "CANCELLED");
  await tx.ticket.updateMany({
    where: { orderId: order.id, status: "PENDING_PAYMENT" },
    data: { status: "PAID" },
  });

  let existingRedemption = null;
  if (order.source === "INVITE") {
    if (!order.inviteId) throw new Error("INVITE_ID_MISSING");
    existingRedemption = await tx.inviteRedemption.findUnique({
      where: { inviteId_userId: { inviteId: order.inviteId, userId: order.userId } },
    });
    if (!existingRedemption) {
      // Claim one use atomically with ticket creation. A precheck alone would
      // let two concurrent redemptions overrun maxUses.
      const used = await tx.$executeRaw`
        UPDATE "EventInvite"
        SET "usedCount" = "usedCount" + 1
        WHERE "id" = ${order.inviteId}
          AND "usedCount" < "maxUses"
          AND "revokedAt" IS NULL
          AND ("expiresAt" IS NULL OR "expiresAt" > ${now})
      `;
      if (used === 0) {
        const invite = await tx.eventInvite.findUnique({ where: { id: order.inviteId } });
        if (!invite || invite.revokedAt) throw new InviteUnavailableError("INVITE_REVOKED");
        if (invite.expiresAt && invite.expiresAt <= now) {
          throw new InviteUnavailableError("INVITE_EXPIRED");
        }
        throw new InviteUnavailableError("INVITE_EXHAUSTED");
      }
    }
  }

  let firstTicketId: string | null = usable[0]?.id ?? null;
  const missing = Math.max(order.quantity - usable.length, 0);
  const parsedAttendees = normalizeAttendees(order.attendees);
  const attendees = parsedAttendees === "invalid" ? null : parsedAttendees;
  for (let index = 0; index < missing; index++) {
    const holder = attendees?.[usable.length + index];
    const ticket = await tx.ticket.create({
      data: {
        orderId: order.id,
        userId: order.userId,
        eventId: order.eventId,
        ticketTypeId: order.ticketTypeId,
        status: "PAID",
        qrSecret: crypto.randomBytes(20).toString("hex"),
        holderName: holder?.name ?? null,
        holderEmail: holder?.email ?? null,
      },
    });
    firstTicketId ??= ticket.id;
  }

  if (order.source === "INVITE" && !existingRedemption) {
    await tx.inviteRedemption.create({
      data: {
        inviteId: order.inviteId!,
        userId: order.userId,
        ticketId: firstTicketId!,
      },
    });
  }

  return tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { tickets: true } });
}
