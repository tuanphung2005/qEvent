import crypto from "node:crypto";
import type { EventInvite, InviteRedemption, Ticket } from "@prisma/client";
import type { Deps } from "../deps";
import type { CurrentUser } from "../lib/auth";
import { InfraError } from "../lib/resilient-fetch";
import type { ServiceResult } from "../lib/result";
import { placeOrder } from "./order.service";

export type CreateInviteInput = {
  eventId: string;
  ticketTypeId: string;
  label?: string;
  maxUses?: number;
  expiresAt?: string;
};

type EventTicketType = { id: string; name: string; price: number };
type EventBody = {
  event?: {
    id: string;
    name: string;
    venue: string;
    startTime: string;
    endTime: string;
    ticketTypes?: EventTicketType[];
  };
};

const MAX_CODE_ATTEMPTS = 3;

function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function newCode(): string {
  return crypto.randomBytes(24).toString("base64url");
}

function inviteState(
  invite: EventInvite,
  now: Date
): "ACTIVE" | "REVOKED" | "EXPIRED" | "EXHAUSTED" {
  if (invite.revokedAt) return "REVOKED";
  if (invite.expiresAt && invite.expiresAt <= now) return "EXPIRED";
  if (invite.usedCount >= invite.maxUses) return "EXHAUSTED";
  return "ACTIVE";
}

export function serializeInvite(invite: EventInvite, now: Date) {
  return {
    id: invite.id,
    eventId: invite.eventId,
    ticketTypeId: invite.ticketTypeId,
    label: invite.label,
    code: invite.code,
    maxUses: invite.maxUses,
    usedCount: invite.usedCount,
    remainingUses: Math.max(0, invite.maxUses - invite.usedCount),
    expiresAt: invite.expiresAt,
    revokedAt: invite.revokedAt,
    createdAt: invite.createdAt,
    status: inviteState(invite, now),
  };
}

async function requireEventAccess(
  deps: Deps,
  user: CurrentUser,
  eventId: string
): Promise<ServiceResult | null> {
  if (user.role === "ORGANIZER") return null;
  if (user.role !== "HOST" && user.role !== "STAFF") {
    return { status: 403, body: { code: "FORBIDDEN", message: "Organizer, host or staff role is required" } };
  }

  try {
    const result = await deps.eventClient.checkEventAccess({
      eventId,
      userId: user.id,
      role: user.role,
    });
    const body = result.body as { allowed?: unknown } | null;
    if (result.status >= 200 && result.status < 300 && body?.allowed === true) return null;
    if (result.status >= 500) {
      return {
        status: 503,
        body: { code: "EVENT_ACCESS_UNAVAILABLE", message: "Event access could not be verified" },
      };
    }
    return {
      status: 403,
      body: { code: "EVENT_FORBIDDEN", message: "You are not assigned to this event" },
    };
  } catch (error) {
    if (error instanceof InfraError) {
      return {
        status: 503,
        body: { code: "EVENT_ACCESS_UNAVAILABLE", message: "Event access could not be verified" },
      };
    }
    throw error;
  }
}

async function loadEvent(deps: Deps, eventId: string): Promise<EventBody["event"] | ServiceResult> {
  let result;
  try {
    result = await deps.eventClient.getEvent(eventId);
  } catch (error) {
    if (error instanceof InfraError) {
      return {
        status: 503,
        body: { code: "EVENT_SERVICE_UNAVAILABLE", message: "Event service is unavailable" },
      };
    }
    throw error;
  }
  if (result.status === 404) {
    return { status: 404, body: { code: "EVENT_NOT_FOUND", message: "Event was not found" } };
  }
  if (result.status < 200 || result.status >= 300) {
    return {
      status: 503,
      body: { code: "EVENT_SERVICE_UNAVAILABLE", message: "Event could not be loaded" },
    };
  }
  return (result.body as EventBody).event;
}

export async function createInvite(
  deps: Deps,
  user: CurrentUser,
  input: CreateInviteInput
): Promise<ServiceResult> {
  const denied = await requireEventAccess(deps, user, input.eventId);
  if (denied) return denied;

  const expiresAt = input.expiresAt ? new Date(input.expiresAt) : null;
  if (input.expiresAt && Number.isNaN(expiresAt!.getTime())) {
    return { status: 422, body: { code: "INVALID_EXPIRY", message: "expiresAt must be a date-time" } };
  }
  if (expiresAt && expiresAt <= deps.now()) {
    return {
      status: 422,
      body: { code: "INVALID_EXPIRY", message: "expiresAt must be in the future" },
    };
  }

  const event = await loadEvent(deps, input.eventId);
  if (!event || "status" in event) {
    return event ?? {
      status: 404,
      body: { code: "EVENT_NOT_FOUND", message: "Event was not found" },
    };
  }

  const ticketType = event.ticketTypes?.find((type) => type.id === input.ticketTypeId);
  if (!ticketType) {
    return {
      status: 404,
      body: { code: "TICKET_TYPE_NOT_FOUND", message: "Ticket type was not found on this event" },
    };
  }
  if (ticketType.price !== 0) {
    return {
      status: 422,
      body: {
        code: "FREE_TICKET_TYPE_REQUIRED",
        message: "Invites require a zero-price ticket type",
      },
    };
  }

  const maxUses = input.maxUses ?? 1;
  if (!Number.isInteger(maxUses) || maxUses < 1 || maxUses > 1000) {
    return {
      status: 422,
      body: { code: "INVALID_MAX_USES", message: "maxUses must be between 1 and 1000" },
    };
  }

  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
    const code = newCode();
    try {
      const invite = await deps.prisma.eventInvite.create({
        data: {
          eventId: input.eventId,
          ticketTypeId: input.ticketTypeId,
          createdBy: user.id,
          label: input.label?.trim() || null,
          codeHash: sha256(code),
          code,
          maxUses,
          expiresAt,
        },
      });
      return {
        status: 201,
        body: { invite: serializeInvite(invite, deps.now()), code },
      };
    } catch (error) {
      if ((error as { code?: string } | null)?.code === "P2002") continue;
      throw error;
    }
  }

  return {
    status: 503,
    body: { code: "INVITE_CODE_UNAVAILABLE", message: "Could not allocate an invite code" },
  };
}

export async function listInvites(
  deps: Deps,
  user: CurrentUser,
  eventId: string
): Promise<ServiceResult> {
  const denied = await requireEventAccess(deps, user, eventId);
  if (denied) return denied;

  const invites = await deps.prisma.eventInvite.findMany({
    where: { eventId },
    orderBy: { createdAt: "desc" },
  });
  const now = deps.now();
  return { status: 200, body: { invites: invites.map((invite) => serializeInvite(invite, now)) } };
}

export async function revokeInvite(
  deps: Deps,
  user: CurrentUser,
  inviteId: string
): Promise<ServiceResult> {
  const invite = await deps.prisma.eventInvite.findUnique({ where: { id: inviteId } });
  if (!invite) {
    return { status: 404, body: { code: "INVITE_NOT_FOUND", message: "Invite was not found" } };
  }
  const denied = await requireEventAccess(deps, user, invite.eventId);
  if (denied) return denied;
  if (user.role !== "ORGANIZER" && invite.createdBy !== user.id) {
    return {
      status: 403,
      body: { code: "FORBIDDEN", message: "Only the creator or an organizer can revoke this invite" },
    };
  }

  const updated = await deps.prisma.eventInvite.update({
    where: { id: inviteId },
    data: { revokedAt: invite.revokedAt ?? deps.now() },
  });
  return { status: 200, body: { invite: serializeInvite(updated, deps.now()) } };
}

/** Public preview. No attendee data, no raw code, no code hash. */
export async function previewInvite(deps: Deps, rawCode: string): Promise<ServiceResult> {
  const invite = await deps.prisma.eventInvite.findUnique({
    where: { codeHash: sha256(rawCode) },
  });
  if (!invite) {
    return { status: 404, body: { code: "INVITE_NOT_FOUND", message: "Invite was not found" } };
  }

  const now = deps.now();
  const state = inviteState(invite, now);
  if (state === "REVOKED") {
    return { status: 410, body: { code: "INVITE_REVOKED", message: "Invite was revoked" } };
  }
  if (state === "EXPIRED") {
    return { status: 410, body: { code: "INVITE_EXPIRED", message: "Invite has expired" } };
  }
  if (state === "EXHAUSTED") {
    return { status: 410, body: { code: "INVITE_EXHAUSTED", message: "Invite has no uses left" } };
  }

  const event = await loadEvent(deps, invite.eventId);
  if (!event || "status" in event) {
    return event ?? {
      status: 404,
      body: { code: "EVENT_NOT_FOUND", message: "Event was not found" },
    };
  }
  const ticketType = event.ticketTypes?.find((type) => type.id === invite.ticketTypeId);

  return {
    status: 200,
    body: {
      invite: {
        eventId: invite.eventId,
        label: invite.label,
        ticketTypeId: invite.ticketTypeId,
        ticketTypeName: ticketType?.name ?? "Khách mời",
        remainingUses: Math.max(0, invite.maxUses - invite.usedCount),
        expiresAt: invite.expiresAt,
      },
      event: {
        id: event.id,
        name: event.name,
        venue: event.venue,
        startTime: event.startTime,
        endTime: event.endTime,
      },
    },
  };
}

type RedeemedTicket = Pick<
  Ticket,
  "id" | "eventId" | "ticketTypeId" | "status" | "checkedInAt" | "createdAt"
>;

function ticketSummary(ticket: RedeemedTicket) {
  return {
    id: ticket.id,
    eventId: ticket.eventId,
    ticketTypeId: ticket.ticketTypeId,
    // Redemption only completes for a confirmed order (placeOrder created the
    // ticket in the same transaction that flipped it to CONFIRMED).
    orderStatus: "CONFIRMED",
    status: ticket.status,
    checkedInAt: ticket.checkedInAt,
    createdAt: ticket.createdAt,
  };
}

export async function redeemInvite(
  deps: Deps,
  user: CurrentUser,
  rawCode: string
): Promise<ServiceResult> {
  if (user.role !== "ATTENDEE") {
    return {
      status: 403,
      body: { code: "ATTENDEE_REQUIRED", message: "Only attendee accounts can redeem invites" },
    };
  }

  const invite = await deps.prisma.eventInvite.findUnique({
    where: { codeHash: sha256(rawCode) },
  });
  if (!invite) {
    return { status: 404, body: { code: "INVITE_NOT_FOUND", message: "Invite was not found" } };
  }

  const existing: (InviteRedemption & { ticket: Ticket }) | null =
    await deps.prisma.inviteRedemption.findUnique({
      where: { inviteId_userId: { inviteId: invite.id, userId: user.id } },
      include: { ticket: true },
    });
  if (existing) {
    return {
      status: 200,
      body: { ticket: ticketSummary(existing.ticket), alreadyRedeemed: true },
    };
  }

  const now = deps.now();
  const state = inviteState(invite, now);
  if (state === "REVOKED") {
    return { status: 410, body: { code: "INVITE_REVOKED", message: "Invite was revoked" } };
  }
  if (state === "EXPIRED") {
    return { status: 410, body: { code: "INVITE_EXPIRED", message: "Invite has expired" } };
  }
  if (state === "EXHAUSTED") {
    return { status: 410, body: { code: "INVITE_EXHAUSTED", message: "Invite has no uses left" } };
  }

  const result = await placeOrder(deps, user, `invite:${invite.id}`, {
    eventId: invite.eventId,
    ticketTypeId: invite.ticketTypeId,
    quantity: 1,
    source: "INVITE",
    inviteId: invite.id,
  });

  if (result.status === 201) {
    const order = (result.body as { order?: { tickets?: Array<RedeemedTicket> } }).order;
    const ticket = order?.tickets?.[0];
    if (!ticket) {
      return {
        status: 502,
        body: { code: "TICKET_ISSUE_FAILED", message: "Order completed without a ticket" },
      };
    }
    return { status: 201, body: { ticket: ticketSummary(ticket), alreadyRedeemed: false } };
  }

  // The order exists but Event service did not answer. It will be reconciled;
  // a 202 would be treated as a success by openapi-fetch and crash the clients,
  // which expect `{ ticket }`. Fail with a retryable code instead.
  if (result.status === 202) {
    return {
      status: 503,
      body: {
        code: "ORDER_PENDING",
        message: "Ticket is being issued. Try again in a few seconds.",
      },
      location: result.location,
    };
  }

  return result;
}
