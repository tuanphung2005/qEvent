import crypto from "node:crypto";
import { describe, expect, it } from "bun:test";
import {
  call,
  createEventViaApi,
  createEventWithTicketType,
  futureIso,
  makeTestApp,
  organizerHeaders,
  prisma,
  serviceHeaders,
} from "./helpers";

function eventBody(overrides: Record<string, unknown> = {}) {
  return {
    name: `Event ${crypto.randomUUID()}`,
    venue: "Test Venue",
    startTime: futureIso(24),
    endTime: futureIso(30),
    maxCapacity: 100,
    ...overrides,
  };
}

describe("event endpoints", () => {
  it("lists events ordered by start time", async () => {
    const { app } = makeTestApp();
    const created = await createEventViaApi(app);

    const result = await call(app, "/api/events");

    expect(result.status).toBe(200);
    expect(result.data.events.some((event: { id: string }) => event.id === created.id)).toBe(true);
    const startTimes = result.data.events.map((event: { startTime: string }) =>
      Date.parse(event.startTime)
    );
    expect([...startTimes].sort((a: number, b: number) => a - b)).toEqual(startTimes);
  });

  it("publishes new events by default", async () => {
    const { app } = makeTestApp();
    const created = await createEventViaApi(app);

    expect(created.status).toBe("PUBLISHED");
    expect(created.salesStartAt).toBeNull();
    expect(created.salesEndAt).toBeNull();
  });

  it("hides drafts, closed, past and out-of-window events from attendees", async () => {
    const { app } = makeTestApp();
    const visible = await createEventViaApi(app);
    const draft = await createEventViaApi(app);
    const closed = await createEventViaApi(app);
    const past = await createEventViaApi(app);
    const notStarted = await createEventViaApi(app);
    const ended = await createEventViaApi(app);

    await prisma.event.update({ where: { id: draft.id }, data: { status: "DRAFT" } });
    await prisma.event.update({ where: { id: closed.id }, data: { status: "SALES_CLOSED" } });
    await prisma.event.update({
      where: { id: past.id },
      data: { startTime: new Date(Date.now() - 2 * 60 * 60 * 1000) },
    });
    await prisma.event.update({
      where: { id: notStarted.id },
      data: { salesStartAt: new Date(Date.now() + 60 * 60 * 1000) },
    });
    await prisma.event.update({
      where: { id: ended.id },
      data: { salesEndAt: new Date(Date.now() - 60 * 60 * 1000) },
    });

    const attendee = await call(app, "/api/events", {
      headers: { "x-user-role": "ATTENDEE" },
    });
    const attendeeIds = attendee.data.events.map((event: { id: string }) => event.id);
    expect(attendeeIds).toContain(visible.id);
    expect(attendeeIds).not.toContain(draft.id);
    expect(attendeeIds).not.toContain(closed.id);
    expect(attendeeIds).not.toContain(past.id);
    expect(attendeeIds).not.toContain(notStarted.id);
    expect(attendeeIds).not.toContain(ended.id);

    const organizer = await call(app, "/api/events", { headers: organizerHeaders() });
    const organizerIds = organizer.data.events.map((event: { id: string }) => event.id);
    expect(organizerIds).toContain(draft.id);
    expect(organizerIds).toContain(closed.id);

    const publicList = await call(app, "/api/public/events");
    const publicIds = publicList.data.events.map((event: { id: string }) => event.id);
    expect(publicIds).toContain(visible.id);
    expect(publicIds).not.toContain(draft.id);
    expect(publicIds).not.toContain(closed.id);
  });

  it("creates an event with rooms, sessions and ticket types", async () => {
    const { app } = makeTestApp();
    const startTime = futureIso(24);
    const endTime = futureIso(30);

    const result = await call(app, "/api/events", {
      method: "POST",
      headers: organizerHeaders(),
      body: {
        name: "Launch Day",
        venue: "Hall A",
        startTime,
        endTime,
        maxCapacity: 50,
        rooms: [{ name: "Main Hall", capacity: 50 }],
        sessions: [
          {
            title: "Opening",
            speaker: "Alex",
            startTime,
            endTime: futureIso(26),
            isLive: true,
          },
        ],
        ticketTypes: [{ name: "Standard", price: 25, quota: 40 }],
      },
    });

    expect(result.status).toBe(201);
    expect(result.data.event.name).toBe("Launch Day");
    expect(result.data.event.reservedCount).toBe(0);
    expect(result.data.event.rooms).toHaveLength(1);
    expect(result.data.event.sessions).toHaveLength(1);
    expect(result.data.event.sessions[0].isLive).toBe(true);
    expect(result.data.event.ticketTypes).toHaveLength(1);
    expect(result.data.event.ticketTypes[0].soldCount).toBe(0);
    expect(result.data.event.ticketTypes[0].available).toBe(40);
  });

  it("rejects callers that are not organizers", async () => {
    const { app } = makeTestApp();

    const anonymous = await call(app, "/api/events", {
      method: "POST",
      body: eventBody(),
    });
    const attendee = await call(app, "/api/events", {
      method: "POST",
      headers: { "x-user-role": "ATTENDEE" },
      body: eventBody(),
    });

    expect(anonymous.status).toBe(403);
    expect(anonymous.data.code).toBe("FORBIDDEN");
    expect(attendee.status).toBe(403);
    expect(attendee.data.code).toBe("FORBIDDEN");
  });

  it("rejects an event whose start is not before its end", async () => {
    const { app } = makeTestApp();

    const result = await call(app, "/api/events", {
      method: "POST",
      headers: organizerHeaders(),
      body: eventBody({ startTime: futureIso(30), endTime: futureIso(24) }),
    });

    expect(result.status).toBe(422);
    expect(result.data.code).toBe("INVALID_EVENT_TIME");
  });

  it("rejects an event that starts in the past", async () => {
    const { app } = makeTestApp();

    const result = await call(app, "/api/events", {
      method: "POST",
      headers: organizerHeaders(),
      body: eventBody({
        startTime: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
        endTime: futureIso(2),
      }),
    });

    expect(result.status).toBe(422);
    expect(result.data.code).toBe("INVALID_EVENT_TIME");
  });

  it("rejects a nested session whose start is not before its end", async () => {
    const { app } = makeTestApp();

    const result = await call(app, "/api/events", {
      method: "POST",
      headers: organizerHeaders(),
      body: eventBody({
        sessions: [
          {
            title: "Broken",
            speaker: "Alex",
            startTime: futureIso(28),
            endTime: futureIso(26),
          },
        ],
      }),
    });

    expect(result.status).toBe(422);
    expect(result.data.code).toBe("INVALID_SESSION_TIME");
  });

  it("validates the sales window and lifecycle status", async () => {
    const { app } = makeTestApp();
    const startTime = futureIso(24);

    const backwards = await call(app, "/api/events", {
      method: "POST",
      headers: organizerHeaders(),
      body: eventBody({
        startTime,
        salesStartAt: futureIso(10),
        salesEndAt: futureIso(8),
      }),
    });
    expect(backwards.status).toBe(422);
    expect(backwards.data.code).toBe("INVALID_SALES_WINDOW");

    const afterStart = await call(app, "/api/events", {
      method: "POST",
      headers: organizerHeaders(),
      body: eventBody({ startTime, salesEndAt: futureIso(25) }),
    });
    expect(afterStart.status).toBe(422);
    expect(afterStart.data.code).toBe("INVALID_SALES_WINDOW");

    const badStatus = await call(app, "/api/events", {
      method: "POST",
      headers: organizerHeaders(),
      body: eventBody({ status: "ARCHIVED" }),
    });
    expect(badStatus.status).toBe(422);
  });

  it("returns event detail and 404 for an unknown id", async () => {
    const { app } = makeTestApp();
    const created = await createEventViaApi(app);

    const found = await call(app, `/api/events/${created.id}`);
    const missing = await call(app, `/api/events/${crypto.randomUUID()}`);

    expect(found.status).toBe(200);
    expect(found.data.event.id).toBe(created.id);
    expect(missing.status).toBe(404);
    expect(missing.data.code).toBe("EVENT_NOT_FOUND");
  });

  it("updates an event and validates the resulting time window", async () => {
    const { app } = makeTestApp();
    const created = await createEventViaApi(app);

    const updated = await call(app, `/api/events/${created.id}`, {
      method: "PATCH",
      headers: organizerHeaders(),
      body: { name: "Renamed", maxCapacity: 200 },
    });
    expect(updated.status).toBe(200);
    expect(updated.data.event.name).toBe("Renamed");
    expect(updated.data.event.maxCapacity).toBe(200);

    const invalid = await call(app, `/api/events/${created.id}`, {
      method: "PATCH",
      headers: organizerHeaders(),
      body: { startTime: futureIso(40) },
    });
    expect(invalid.status).toBe(422);
    expect(invalid.data.code).toBe("INVALID_EVENT_TIME");
  });

  it("refuses to lower capacity below the reserved seats", async () => {
    const { app } = makeTestApp();
    const { event, ticketType } = await createEventWithTicketType({ maxCapacity: 10, quota: 10 });

    const held = await call(app, "/internal/reservations", {
      method: "POST",
      headers: serviceHeaders(),
      body: {
        operationId: crypto.randomUUID(),
        eventId: event.id,
        ticketTypeId: ticketType.id,
        quantity: 2,
      },
    });
    expect(held.status).toBe(201);

    const result = await call(app, `/api/events/${event.id}`, {
      method: "PATCH",
      headers: organizerHeaders(),
      body: { maxCapacity: 1 },
    });

    expect(result.status).toBe(409);
    expect(result.data.code).toBe("CAPACITY_BELOW_RESERVED");
  });

  it("keeps reservedCount <= maxCapacity under concurrent update and reservation", async () => {
    const { app } = makeTestApp();
    const { event, ticketType } = await createEventWithTicketType({ maxCapacity: 10, quota: 10 });

    const [patch, reservation] = await Promise.all([
      call(app, `/api/events/${event.id}`, {
        method: "PATCH",
        headers: organizerHeaders(),
        body: { maxCapacity: 2 },
      }),
      call(app, "/internal/reservations", {
        method: "POST",
        headers: serviceHeaders(),
        body: {
          operationId: crypto.randomUUID(),
          eventId: event.id,
          ticketTypeId: ticketType.id,
          quantity: 8,
        },
      }),
    ]);

    expect([200, 409]).toContain(patch.status);
    expect([201, 409]).toContain(reservation.status);
    // Exactly one side can win: lowering capacity or holding the seats.
    expect([patch.status, reservation.status].filter((status) => status < 300)).toHaveLength(1);

    const stored = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(stored.reservedCount).toBeLessThanOrEqual(stored.maxCapacity);
  });

  it("adds a room, a session and a ticket type to an existing event", async () => {
    const { app } = makeTestApp();
    const created = await createEventViaApi(app);

    const room = await call(app, `/api/events/${created.id}/rooms`, {
      method: "POST",
      headers: organizerHeaders(),
      body: { name: "Side Room", capacity: 20 },
    });
    const session = await call(app, `/api/events/${created.id}/sessions`, {
      method: "POST",
      headers: organizerHeaders(),
      body: {
        title: "Workshop",
        speaker: "Bao",
        startTime: futureIso(25),
        endTime: futureIso(26),
      },
    });
    const ticketType = await call(app, `/api/events/${created.id}/ticket-types`, {
      method: "POST",
      headers: organizerHeaders(),
      body: { name: "VIP", price: 90, quota: 10 },
    });

    expect(room.status).toBe(201);
    expect(room.data.room.name).toBe("Side Room");
    expect(session.status).toBe(201);
    expect(session.data.session.title).toBe("Workshop");
    expect(ticketType.status).toBe(201);
    expect(ticketType.data.ticketType.available).toBe(10);

    const detail = await call(app, `/api/events/${created.id}`);
    expect(detail.data.event.rooms).toHaveLength(1);
    expect(detail.data.event.sessions).toHaveLength(1);
    expect(detail.data.event.ticketTypes).toHaveLength(2);
  });

  it("returns 404 when adding a child to an unknown event", async () => {
    const { app } = makeTestApp();
    const id = crypto.randomUUID();

    const room = await call(app, `/api/events/${id}/rooms`, {
      method: "POST",
      headers: organizerHeaders(),
      body: { name: "Ghost", capacity: 1 },
    });
    const session = await call(app, `/api/events/${id}/sessions`, {
      method: "POST",
      headers: organizerHeaders(),
      body: {
        title: "Ghost",
        speaker: "Nobody",
        startTime: futureIso(25),
        endTime: futureIso(26),
      },
    });
    const ticketType = await call(app, `/api/events/${id}/ticket-types`, {
      method: "POST",
      headers: organizerHeaders(),
      body: { name: "Ghost", price: 1, quota: 1 },
    });

    for (const result of [room, session, ticketType]) {
      expect(result.status).toBe(404);
      expect(result.data.code).toBe("EVENT_NOT_FOUND");
    }
  });

  it("scopes a HOST to assigned events only", async () => {
    const { app } = makeTestApp();
    const assigned = await createEventViaApi(app);
    const other = await createEventViaApi(app);
    const hostId = crypto.randomUUID();
    const hostHeaders = { "x-user-role": "HOST", "x-user-id": hostId };

    const before = await call(app, "/api/events", { headers: hostHeaders });
    expect(before.data.events.some((event: { id: string }) => event.id === assigned.id)).toBe(false);

    const assignedResult = await call(app, `/api/events/${assigned.id}/hosts/${hostId}`, {
      method: "PUT",
      headers: organizerHeaders(),
    });
    expect(assignedResult.status).toBe(201);

    const after = await call(app, "/api/events", { headers: hostHeaders });
    expect(after.data.events.some((event: { id: string }) => event.id === assigned.id)).toBe(true);
    expect(after.data.events.some((event: { id: string }) => event.id === other.id)).toBe(false);

    expect((await call(app, `/api/events/${assigned.id}`, { headers: hostHeaders })).status).toBe(
      200,
    );
    const denied = await call(app, `/api/events/${other.id}`, { headers: hostHeaders });
    expect(denied.status).toBe(403);
    expect(denied.data.code).toBe("EVENT_FORBIDDEN");

    const unassigned = await call(app, `/api/events/${assigned.id}/hosts/${hostId}`, {
      method: "DELETE",
      headers: organizerHeaders(),
    });
    expect(unassigned.status).toBe(204);

    const final = await call(app, "/api/events", { headers: hostHeaders });
    expect(final.data.events.some((event: { id: string }) => event.id === assigned.id)).toBe(false);
  });

  it("keeps host assignment endpoints organizer-only", async () => {
    const { app } = makeTestApp();
    const event = await createEventViaApi(app);
    const userId = crypto.randomUUID();

    const list = await call(app, `/api/events/${event.id}/hosts`);
    const assign = await call(app, `/api/events/${event.id}/hosts/${userId}`, {
      method: "PUT",
    });
    expect(list.status).toBe(403);
    expect(assign.status).toBe(403);
  });
});

describe("event staff assignment and scope", () => {
  it("scopes STAFF and HOST event lists to assignments", async () => {
    const { app } = makeTestApp();
    const event = await createEventViaApi(app);
    const other = await createEventViaApi(app);
    const staffId = crypto.randomUUID();
    const hostId = crypto.randomUUID();

    await call(app, `/api/events/${event.id}/staff/${staffId}`, {
      method: "PUT",
      headers: organizerHeaders(),
    });
    await call(app, `/api/events/${event.id}/hosts/${hostId}`, {
      method: "PUT",
      headers: organizerHeaders(),
    });

    const staffList = await call(app, "/api/events", {
      headers: { "x-user-role": "STAFF", "x-user-id": staffId },
    });
    const hostList = await call(app, "/api/events", {
      headers: { "x-user-role": "HOST", "x-user-id": hostId },
    });

    expect(staffList.data.events.map((item: { id: string }) => item.id)).toEqual([event.id]);
    expect(hostList.data.events.map((item: { id: string }) => item.id)).toEqual([event.id]);
    expect(staffList.data.events.some((item: { id: string }) => item.id === other.id)).toBe(false);
  });

  it("forbids an unassigned STAFF from reading event detail", async () => {
    const { app } = makeTestApp();
    const event = await createEventViaApi(app);
    const result = await call(app, `/api/events/${event.id}`, {
      headers: { "x-user-role": "STAFF", "x-user-id": crypto.randomUUID() },
    });
    expect(result.status).toBe(403);
    expect(result.data.code).toBe("EVENT_FORBIDDEN");
  });

  it("keeps staff assignment organizer-only and idempotent", async () => {
    const { app } = makeTestApp();
    const event = await createEventViaApi(app);
    const userId = crypto.randomUUID();

    const denied = await call(app, `/api/events/${event.id}/staff/${userId}`, {
      method: "PUT",
      headers: { "x-user-role": "STAFF" },
    });
    expect(denied.status).toBe(403);

    const first = await call(app, `/api/events/${event.id}/staff/${userId}`, {
      method: "PUT",
      headers: organizerHeaders(),
    });
    const second = await call(app, `/api/events/${event.id}/staff/${userId}`, {
      method: "PUT",
      headers: organizerHeaders(),
    });
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);

    const list = await call(app, `/api/events/${event.id}/staff`, {
      headers: organizerHeaders(),
    });
    expect(list.data.staff).toHaveLength(1);
    expect(list.data.staff[0].userId).toBe(userId);

    const removed = await call(app, `/api/events/${event.id}/staff/${userId}`, {
      method: "DELETE",
      headers: organizerHeaders(),
    });
    expect(removed.status).toBe(204);
  });

  it("answers internal event access for host, staff and organizer", async () => {
    const { app } = makeTestApp();
    const event = await createEventViaApi(app);
    const staffId = crypto.randomUUID();

    await call(app, `/api/events/${event.id}/staff/${staffId}`, {
      method: "PUT",
      headers: organizerHeaders(),
    });

    const allowed = await call(
      app,
      `/internal/events/${event.id}/access?userId=${staffId}&role=STAFF`,
      { headers: serviceHeaders() }
    );
    const denied = await call(
      app,
      `/internal/events/${event.id}/access?userId=${crypto.randomUUID()}&role=STAFF`,
      { headers: serviceHeaders() }
    );
    const organizer = await call(
      app,
      `/internal/events/${event.id}/access?userId=${crypto.randomUUID()}&role=ORGANIZER`,
      { headers: serviceHeaders() }
    );

    expect(allowed.status).toBe(200);
    expect(allowed.data.allowed).toBe(true);
    expect(denied.data.allowed).toBe(false);
    expect(organizer.data.allowed).toBe(true);

    const unauthorized = await call(
      app,
      `/internal/events/${event.id}/access?userId=${staffId}&role=STAFF`
    );
    expect(unauthorized.status).toBe(401);
  });
});

describe("event deletion and user assignments", () => {
  it("deletes an event with its relations and assignments", async () => {
    const { app } = makeTestApp();
    const event = await createEventViaApi(app);
    const userId = crypto.randomUUID();

    await call(app, `/api/events/${event.id}/hosts/${userId}`, {
      method: "PUT",
      headers: organizerHeaders(),
    });
    await call(app, `/api/events/${event.id}/staff/${userId}`, {
      method: "PUT",
      headers: organizerHeaders(),
    });

    const denied = await call(app, `/api/events/${event.id}`, {
      method: "DELETE",
      headers: { "x-user-role": "STAFF" },
    });
    expect(denied.status).toBe(403);

    const deleted = await call(app, `/api/events/${event.id}`, {
      method: "DELETE",
      headers: organizerHeaders(),
    });
    expect(deleted.status).toBe(204);

    expect((await call(app, `/api/events/${event.id}`)).status).toBe(404);
    expect(await prisma.eventHost.count({ where: { eventId: event.id } })).toBe(0);
    expect(await prisma.eventStaff.count({ where: { eventId: event.id } })).toBe(0);
    expect(await prisma.room.count({ where: { eventId: event.id } })).toBe(0);
    expect(await prisma.session.count({ where: { eventId: event.id } })).toBe(0);
    expect(await prisma.ticketType.count({ where: { eventId: event.id } })).toBe(0);
  });

  it("refuses to delete an event with sold tickets or held seats", async () => {
    const { app } = makeTestApp();
    const sold = await createEventWithTicketType();
    await prisma.ticketType.update({
      where: { id: sold.ticketType.id },
      data: { soldCount: 1 },
    });

    const soldResult = await call(app, `/api/events/${sold.event.id}`, {
      method: "DELETE",
      headers: organizerHeaders(),
    });
    expect(soldResult.status).toBe(409);
    expect(soldResult.data.code).toBe("EVENT_HAS_SALES");

    const held = await createEventWithTicketType();
    await prisma.event.update({ where: { id: held.event.id }, data: { reservedCount: 1 } });
    const heldResult = await call(app, `/api/events/${held.event.id}`, {
      method: "DELETE",
      headers: organizerHeaders(),
    });
    expect(heldResult.status).toBe(409);
    expect(heldResult.data.code).toBe("EVENT_HAS_SALES");
  });

  it("lists and clears every assignment for one user", async () => {
    const { app } = makeTestApp();
    const hosted = await createEventViaApi(app);
    const staffed = await createEventViaApi(app);
    const userId = crypto.randomUUID();

    await call(app, `/api/events/${hosted.id}/hosts/${userId}`, {
      method: "PUT",
      headers: organizerHeaders(),
    });
    await call(app, `/api/events/${staffed.id}/staff/${userId}`, {
      method: "PUT",
      headers: organizerHeaders(),
    });

    const listed = await call(app, `/internal/users/${userId}/assignments`, {
      headers: serviceHeaders(),
    });
    expect(listed.status).toBe(200);
    expect(listed.data.assignments).toHaveLength(2);
    expect(
      listed.data.assignments.map((item: { eventId: string; role: string }) => [
        item.eventId,
        item.role,
      ])
    ).toEqual(
      expect.arrayContaining([
        [hosted.id, "HOST"],
        [staffed.id, "STAFF"],
      ])
    );

    const cleared = await call(app, `/internal/users/${userId}/assignments`, {
      method: "DELETE",
      headers: serviceHeaders(),
    });
    expect(cleared.status).toBe(200);
    expect(cleared.data.removed).toBe(2);

    const after = await call(app, `/internal/users/${userId}/assignments`, {
      headers: serviceHeaders(),
    });
    expect(after.data.assignments).toEqual([]);

    const unauthorized = await call(app, `/internal/users/${userId}/assignments`);
    expect(unauthorized.status).toBe(401);
  });
});
