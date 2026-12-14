import { Prisma } from "@prisma/client";
import type { Deps } from "../deps";
import type { ServiceResult } from "../lib/result";

export type RoomInput = { name: string; capacity: number };
export type SessionInput = {
  title: string;
  speaker: string;
  startTime: string;
  endTime: string;
  isLive?: boolean;
};
export type TicketTypeInput = { name: string; price: number; quota: number };

export const EVENT_STATUSES = ["DRAFT", "PUBLISHED", "SALES_CLOSED"] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export type EventInput = {
  name: string;
  venue: string;
  startTime: string;
  endTime: string;
  maxCapacity: number;
  status?: EventStatus;
  salesStartAt?: string | null;
  salesEndAt?: string | null;
  rooms?: RoomInput[];
  sessions?: SessionInput[];
  ticketTypes?: TicketTypeInput[];
};

export type EventViewer = { role?: string; userId?: string };

export type EventUpdateInput = Partial<Omit<EventInput, "rooms" | "sessions" | "ticketTypes">>;

const eventInclude = { rooms: true, sessions: true, ticketTypes: true } as const;
type EventWithRelations = Prisma.EventGetPayload<{ include: typeof eventInclude }>;

function parseTime(value: string): Date | null {
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? new Date(ms) : null;
}

function isEventStatus(value: string): value is EventStatus {
  return (EVENT_STATUSES as readonly string[]).includes(value);
}

function invalidEventStatus(): ServiceResult {
  return {
    status: 422,
    body: {
      code: "INVALID_EVENT_STATUS",
      message: `status must be one of ${EVENT_STATUSES.join(", ")}`,
    },
  };
}

function invalidSalesWindow(): ServiceResult {
  return {
    status: 422,
    body: {
      code: "INVALID_SALES_WINDOW",
      message: "Sales must start before they end and must end by the event start time",
    },
  };
}

/** Resolves an optional timestamp; `undefined` means "return the fallback". */
function windowTime(
  value: string | null | undefined,
  fallback: Date | null
): Date | null | "invalid" {
  if (value === undefined) return fallback;
  if (value === null) return null;
  return parseTime(value) ?? "invalid";
}

function validateSalesWindow(
  status: string,
  salesStartAt: Date | null,
  salesEndAt: Date | null,
  eventStart: Date
): ServiceResult | null {
  if (!isEventStatus(status)) return invalidEventStatus();
  if (salesStartAt && salesEndAt && salesStartAt >= salesEndAt) return invalidSalesWindow();
  if (salesStartAt && salesStartAt >= eventStart) return invalidSalesWindow();
  if (salesEndAt && salesEndAt > eventStart) return invalidSalesWindow();
  return null;
}

/** Events an attendee may buy from: published, future and inside the sales window. */
export function onSaleEventWhere(now: Date): Prisma.EventWhereInput {
  return {
    status: "PUBLISHED",
    startTime: { gt: now },
    AND: [
      { OR: [{ salesStartAt: null }, { salesStartAt: { lte: now } }] },
      { OR: [{ salesEndAt: null }, { salesEndAt: { gte: now } }] },
    ],
  };
}

function invalidEventTime(): ServiceResult {
  return {
    status: 422,
    body: { code: "INVALID_EVENT_TIME", message: "Start time must be before end time" },
  };
}

function invalidSessionTime(): ServiceResult {
  return {
    status: 422,
    body: {
      code: "INVALID_SESSION_TIME",
      message: "Session start time must be before end time",
    },
  };
}

function eventNotFound(): ServiceResult {
  return { status: 404, body: { code: "EVENT_NOT_FOUND", message: "Event was not found" } };
}

export function serializeEvent(event: EventWithRelations) {
  return {
    id: event.id,
    name: event.name,
    venue: event.venue,
    startTime: event.startTime,
    endTime: event.endTime,
    maxCapacity: event.maxCapacity,
    reservedCount: event.reservedCount,
    status: event.status,
    salesStartAt: event.salesStartAt,
    salesEndAt: event.salesEndAt,
    createdAt: event.createdAt,
    rooms: event.rooms.map((room) => ({
      id: room.id,
      name: room.name,
      capacity: room.capacity,
    })),
    sessions: event.sessions.map((session) => ({
      id: session.id,
      title: session.title,
      speaker: session.speaker,
      startTime: session.startTime,
      endTime: session.endTime,
      isLive: session.isLive,
    })),
    ticketTypes: event.ticketTypes.map((type) => ({
      id: type.id,
      name: type.name,
      price: type.price,
      quota: type.quota,
      soldCount: type.soldCount,
      available: type.quota - type.soldCount,
    })),
  };
}

function validateSessions(sessions: SessionInput[]): ServiceResult | null {
  for (const session of sessions) {
    const startTime = parseTime(session.startTime);
    const endTime = parseTime(session.endTime);
    if (!startTime || !endTime || startTime >= endTime) return invalidSessionTime();
  }
  return null;
}

function toSessionData(session: SessionInput) {
  return {
    title: session.title,
    speaker: session.speaker,
    startTime: parseTime(session.startTime)!,
    endTime: parseTime(session.endTime)!,
    isLive: session.isLive ?? false,
  };
}

export async function listEvents(deps: Deps, viewer: EventViewer = {}) {
  const scoped =
    viewer.role === "HOST" && viewer.userId
      ? { hosts: { some: { userId: viewer.userId } } }
      : viewer.role === "STAFF" && viewer.userId
        ? { staff: { some: { userId: viewer.userId } } }
        : viewer.role === "ORGANIZER"
          ? undefined
          : onSaleEventWhere(deps.now());

  const events = await deps.prisma.event.findMany({
    where: scoped,
    include: eventInclude,
    orderBy: { startTime: "asc" },
  });
  return events.map(serializeEvent);
}

/** Anonymous catalogue: only events a logged-in attendee could also buy from. */
export async function listPublicEvents(deps: Deps) {
  const events = await deps.prisma.event.findMany({
    where: onSaleEventWhere(deps.now()),
    include: eventInclude,
    orderBy: { startTime: "asc" },
  });
  return events.map(serializeEvent);
}

export async function getEvent(
  deps: Deps,
  id: string,
  viewer: EventViewer = {}
): Promise<ServiceResult> {
  const event = await deps.prisma.event.findUnique({ where: { id }, include: eventInclude });
  if (!event) return eventNotFound();

  if (viewer.role === "HOST" && viewer.userId && !(await isEventHost(deps, id, viewer.userId))) {
    return {
      status: 403,
      body: { code: "EVENT_FORBIDDEN", message: "Host is not assigned to this event" },
    };
  }
  if (viewer.role === "STAFF" && viewer.userId && !(await isEventStaff(deps, id, viewer.userId))) {
    return {
      status: 403,
      body: { code: "EVENT_FORBIDDEN", message: "Staff is not assigned to this event" },
    };
  }
  return { status: 200, body: { event: serializeEvent(event) } };
}

export async function createEvent(deps: Deps, input: EventInput): Promise<ServiceResult> {
  const startTime = parseTime(input.startTime);
  const endTime = parseTime(input.endTime);
  if (!startTime || !endTime || startTime >= endTime || startTime.getTime() < deps.now().getTime()) {
    return invalidEventTime();
  }

  const status = input.status ?? "PUBLISHED";
  const salesStartAt = windowTime(input.salesStartAt, null);
  const salesEndAt = windowTime(input.salesEndAt, null);
  if (salesStartAt === "invalid" || salesEndAt === "invalid") return invalidSalesWindow();
  const invalidWindow = validateSalesWindow(status, salesStartAt, salesEndAt, startTime);
  if (invalidWindow) return invalidWindow;

  if (input.sessions?.length) {
    const invalid = validateSessions(input.sessions);
    if (invalid) return invalid;
  }

  const event = await deps.prisma.event.create({
    data: {
      name: input.name,
      venue: input.venue,
      startTime,
      endTime,
      maxCapacity: input.maxCapacity,
      status,
      salesStartAt,
      salesEndAt,
      rooms: input.rooms?.length ? { create: input.rooms } : undefined,
      sessions: input.sessions?.length
        ? { create: input.sessions.map(toSessionData) }
        : undefined,
      ticketTypes: input.ticketTypes?.length ? { create: input.ticketTypes } : undefined,
    },
    include: eventInclude,
  });

  return { status: 201, body: { event: serializeEvent(event) } };
}

export async function updateEvent(
  deps: Deps,
  id: string,
  input: EventUpdateInput
): Promise<ServiceResult> {
  const current = await deps.prisma.event.findUnique({ where: { id } });
  if (!current) return eventNotFound();

  const startTime = input.startTime === undefined ? current.startTime : parseTime(input.startTime);
  const endTime = input.endTime === undefined ? current.endTime : parseTime(input.endTime);
  const startChanged = input.startTime !== undefined;

  if (
    !startTime ||
    !endTime ||
    startTime >= endTime ||
    (startChanged && startTime.getTime() < deps.now().getTime())
  ) {
    return invalidEventTime();
  }

  const status = input.status ?? current.status;
  const salesStartAt = windowTime(input.salesStartAt, current.salesStartAt);
  const salesEndAt = windowTime(input.salesEndAt, current.salesEndAt);
  if (salesStartAt === "invalid" || salesEndAt === "invalid") return invalidSalesWindow();
  const invalidWindow = validateSalesWindow(status, salesStartAt, salesEndAt, startTime);
  if (invalidWindow) return invalidWindow;

  if (input.maxCapacity !== undefined) {
    // Check and write in one atomic statement. A read-then-write would race
    // with a concurrent reservation and could leave maxCapacity < reservedCount.
    const applied = await deps.prisma.$executeRaw`
      UPDATE "Event"
      SET "maxCapacity" = ${input.maxCapacity}
      WHERE "id" = ${id}
        AND "reservedCount" <= ${input.maxCapacity}
    `;

    if (applied === 0) {
      return {
        status: 409,
        body: {
          code: "CAPACITY_BELOW_RESERVED",
          message: "maxCapacity cannot be lower than the number of reserved seats",
        },
      };
    }
  }

  const event = await deps.prisma.event.update({
    where: { id },
    data: {
      name: input.name,
      venue: input.venue,
      maxCapacity: input.maxCapacity,
      status,
      salesStartAt,
      salesEndAt,
      startTime: input.startTime === undefined ? undefined : startTime,
      endTime: input.endTime === undefined ? undefined : endTime,
    },
    include: eventInclude,
  });

  return { status: 200, body: { event: serializeEvent(event) } };
}

/**
 * Hard-deletes an event and its rooms, sessions, ticket types, reservations and
 * assignments. Events with any sold ticket or held seat are refused: the
 * admission database keeps orders/tickets keyed by eventId and would orphan them.
 */
export async function deleteEvent(deps: Deps, id: string): Promise<ServiceResult> {
  const deleted = await deps.prisma.event.deleteMany({
    where: {
      id,
      reservedCount: 0,
      ticketTypes: { none: { soldCount: { gt: 0 } } },
    },
  });
  if (deleted.count === 1) return { status: 204, body: null };

  if (!(await eventExists(deps, id))) return eventNotFound();
  return {
    status: 409,
    body: {
      code: "EVENT_HAS_SALES",
      message: "Event has sold tickets or reserved seats and cannot be deleted",
    },
  };
}

async function eventExists(deps: Deps, id: string): Promise<boolean> {
  const found = await deps.prisma.event.findUnique({ where: { id }, select: { id: true } });
  return Boolean(found);
}

export async function addRoom(
  deps: Deps,
  eventId: string,
  input: RoomInput
): Promise<ServiceResult> {
  if (!(await eventExists(deps, eventId))) return eventNotFound();
  const room = await deps.prisma.room.create({ data: { ...input, eventId } });
  return { status: 201, body: { room } };
}

export async function addSession(
  deps: Deps,
  eventId: string,
  input: SessionInput
): Promise<ServiceResult> {
  if (!(await eventExists(deps, eventId))) return eventNotFound();
  const invalid = validateSessions([input]);
  if (invalid) return invalid;
  const session = await deps.prisma.session.create({
    data: { ...toSessionData(input), eventId },
  });
  return { status: 201, body: { session } };
}

export async function updateRoom(
  deps: Deps,
  eventId: string,
  roomId: string,
  input: Partial<RoomInput>
): Promise<ServiceResult> {
  const room = await deps.prisma.room.findFirst({ where: { id: roomId, eventId } });
  if (!room) {
    return { status: 404, body: { code: "ROOM_NOT_FOUND", message: "Room was not found" } };
  }
  const updated = await deps.prisma.room.update({ where: { id: room.id }, data: input });
  return { status: 200, body: { room: updated } };
}

export async function updateSession(
  deps: Deps,
  eventId: string,
  sessionId: string,
  input: Partial<SessionInput>
): Promise<ServiceResult> {
  const session = await deps.prisma.session.findFirst({ where: { id: sessionId, eventId } });
  if (!session) {
    return {
      status: 404,
      body: { code: "SESSION_NOT_FOUND", message: "Session was not found" },
    };
  }

  const startTime =
    input.startTime === undefined ? session.startTime : parseTime(input.startTime);
  const endTime = input.endTime === undefined ? session.endTime : parseTime(input.endTime);
  if (!startTime || !endTime || startTime >= endTime) return invalidSessionTime();

  const updated = await deps.prisma.session.update({
    where: { id: session.id },
    data: {
      title: input.title,
      speaker: input.speaker,
      startTime,
      endTime,
      isLive: input.isLive,
    },
  });
  return { status: 200, body: { session: updated } };
}

export async function updateTicketType(
  deps: Deps,
  eventId: string,
  ticketTypeId: string,
  input: Partial<TicketTypeInput>
): Promise<ServiceResult> {
  const ticketType = await deps.prisma.ticketType.findFirst({
    where: { id: ticketTypeId, eventId },
  });
  if (!ticketType) {
    return {
      status: 404,
      body: { code: "TICKET_TYPE_NOT_FOUND", message: "Ticket type was not found" },
    };
  }
  // Conditional write: a reservation can increment soldCount between the read
  // above and the update, so the quota floor must be part of the WHERE clause.
  const changed = await deps.prisma.ticketType.updateMany({
    where: {
      id: ticketType.id,
      ...(input.quota === undefined ? {} : { soldCount: { lte: input.quota } }),
    },
    data: input,
  });
  if (changed.count === 0) {
    return {
      status: 409,
      body: {
        code: "QUOTA_BELOW_SOLD",
        message: "quota cannot be lower than the number of sold tickets",
      },
    };
  }

  const updated = await deps.prisma.ticketType.findUniqueOrThrow({
    where: { id: ticketType.id },
  });
  return {
    status: 200,
    body: {
      ticketType: {
        ...updated,
        available: updated.quota - updated.soldCount,
      },
    },
  };
}

export async function addTicketType(
  deps: Deps,
  eventId: string,
  input: TicketTypeInput
): Promise<ServiceResult> {
  if (!(await eventExists(deps, eventId))) return eventNotFound();
  const ticketType = await deps.prisma.ticketType.create({ data: { ...input, eventId } });
  return {
    status: 201,
    body: {
      ticketType: {
        ...ticketType,
        available: ticketType.quota - ticketType.soldCount,
      },
    },
  };
}

export async function getInternalEvent(deps: Deps, id: string): Promise<ServiceResult> {
  return getEvent(deps, id);
}

export async function getInternalSession(
  deps: Deps,
  id: string,
  hostUserId?: string
): Promise<ServiceResult> {
  const session = await deps.prisma.session.findUnique({
    where: { id },
    include: { event: { select: { id: true, name: true, startTime: true, endTime: true } } },
  });
  if (!session) {
    return { status: 404, body: { code: "SESSION_NOT_FOUND", message: "Session was not found" } };
  }
  return {
    status: 200,
    body: {
      session: {
        id: session.id,
        title: session.title,
        speaker: session.speaker,
        startTime: session.startTime,
        endTime: session.endTime,
        isLive: session.isLive,
        event: session.event,
        hostAssigned: hostUserId
          ? await isEventHost(deps, session.event.id, hostUserId)
          : false,
      },
    },
  };
}

export async function isEventHost(deps: Deps, eventId: string, userId: string): Promise<boolean> {
  const row = await deps.prisma.eventHost.findUnique({
    where: { eventId_userId: { eventId, userId } },
    select: { id: true },
  });
  return Boolean(row);
}

export async function isEventStaff(deps: Deps, eventId: string, userId: string): Promise<boolean> {
  const row = await deps.prisma.eventStaff.findUnique({
    where: { eventId_userId: { eventId, userId } },
    select: { id: true },
  });
  return Boolean(row);
}

/** The gate asks this before every online scan and once per offline batch. */
export async function canAccessEvent(
  deps: Deps,
  eventId: string,
  userId: string,
  role: string
): Promise<boolean> {
  if (role === "ORGANIZER") return true;
  if (role === "HOST") return isEventHost(deps, eventId, userId);
  if (role === "STAFF") return isEventStaff(deps, eventId, userId);
  return false;
}

export async function listEventHosts(deps: Deps, eventId: string): Promise<ServiceResult> {
  const event = await deps.prisma.event.findUnique({ where: { id: eventId }, select: { id: true } });
  if (!event) return eventNotFound();
  const hosts = await deps.prisma.eventHost.findMany({
    where: { eventId },
    orderBy: { createdAt: "asc" },
  });
  return { status: 200, body: { eventId, hosts } };
}

export async function assignEventHost(
  deps: Deps,
  eventId: string,
  userId: string
): Promise<ServiceResult> {
  const event = await deps.prisma.event.findUnique({ where: { id: eventId }, select: { id: true } });
  if (!event) return eventNotFound();
  const host = await deps.prisma.eventHost.upsert({
    where: { eventId_userId: { eventId, userId } },
    update: {},
    create: { eventId, userId },
  });
  return { status: 201, body: { host } };
}

export async function unassignEventHost(
  deps: Deps,
  eventId: string,
  userId: string
): Promise<ServiceResult> {
  const event = await deps.prisma.event.findUnique({ where: { id: eventId }, select: { id: true } });
  if (!event) return eventNotFound();
  await deps.prisma.eventHost.deleteMany({ where: { eventId, userId } });
  return { status: 204, body: null };
}

export async function listEventStaff(deps: Deps, eventId: string): Promise<ServiceResult> {
  const event = await deps.prisma.event.findUnique({ where: { id: eventId }, select: { id: true } });
  if (!event) return eventNotFound();
  const staff = await deps.prisma.eventStaff.findMany({
    where: { eventId },
    orderBy: { createdAt: "asc" },
  });
  return { status: 200, body: { eventId, staff } };
}

export async function assignEventStaff(
  deps: Deps,
  eventId: string,
  userId: string
): Promise<ServiceResult> {
  const event = await deps.prisma.event.findUnique({ where: { id: eventId }, select: { id: true } });
  if (!event) return eventNotFound();
  const staff = await deps.prisma.eventStaff.upsert({
    where: { eventId_userId: { eventId, userId } },
    update: {},
    create: { eventId, userId },
  });
  return { status: 201, body: { staff } };
}

export async function unassignEventStaff(
  deps: Deps,
  eventId: string,
  userId: string
): Promise<ServiceResult> {
  const event = await deps.prisma.event.findUnique({ where: { id: eventId }, select: { id: true } });
  if (!event) return eventNotFound();
  await deps.prisma.eventStaff.deleteMany({ where: { eventId, userId } });
  return { status: 204, body: null };
}

/** Admission asks this before deleting a managed HOST/STAFF account. */
export async function listUserAssignments(deps: Deps, userId: string): Promise<ServiceResult> {
  const [hosts, staff] = await Promise.all([
    deps.prisma.eventHost.findMany({
      where: { userId },
      include: { event: { select: { id: true, name: true } } },
      orderBy: { createdAt: "asc" },
    }),
    deps.prisma.eventStaff.findMany({
      where: { userId },
      include: { event: { select: { id: true, name: true } } },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  const assignments = [
    ...hosts.map((row) => ({
      eventId: row.event.id,
      eventName: row.event.name,
      role: "HOST" as const,
    })),
    ...staff.map((row) => ({
      eventId: row.event.id,
      eventName: row.event.name,
      role: "STAFF" as const,
    })),
  ];
  return { status: 200, body: { assignments } };
}

/** Deletes every event assignment for a user so the admission account can be removed. */
export async function clearUserAssignments(deps: Deps, userId: string): Promise<ServiceResult> {
  const [hosts, staff] = await deps.prisma.$transaction([
    deps.prisma.eventHost.deleteMany({ where: { userId } }),
    deps.prisma.eventStaff.deleteMany({ where: { userId } }),
  ]);
  return { status: 200, body: { removed: hosts.count + staff.count } };
}
