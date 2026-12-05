import crypto from "node:crypto";
import { describe, expect, it } from "bun:test";
import { InfraError } from "../src/lib/resilient-fetch";
import { generateTotp, signQrToken } from "../src/lib/qr";
import {
  FakeEventClient,
  buyTicket,
  call,
  makeTestApp,
  prisma,
  qrFor,
  registerAttendee,
  registerStaff,
} from "./helpers";

const fake = new FakeEventClient();
const { app, deps } = makeTestApp({ eventClient: fake });

async function issueTicket(token: string, quantity = 1) {
  const order = await buyTicket(app, token, { quantity });
  const tickets = await prisma.ticket.findMany({
    where: { orderId: order.id },
    orderBy: { createdAt: "asc" },
  });
  return { order, tickets, ticket: tickets[0] };
}

async function getQrToken(token: string, ticketId: string) {
  const result = await call(app, `/api/tickets/${ticketId}/qr-token`, { token });
  return result;
}

function scan(token: string | undefined, qrToken: string, deviceId = "gate-1") {
  return call(app, "/api/checkins", {
    method: "POST",
    token,
    body: { qrToken, deviceId },
  });
}

describe("online check-in", () => {
  it("accepts a valid dynamic QR and records a check-in log", async () => {
    const buyer = await registerAttendee(app);
    const staff = await registerStaff(app);
    const { ticket } = await issueTicket(buyer.token);

    const qr = await getQrToken(buyer.token, ticket.id);
    expect(qr.status).toBe(200);
    expect(qr.data.qrToken).toBeString();
    expect(qr.data.expiresIn).toBeGreaterThan(0);

    const result = await scan(staff.token, qr.data.qrToken);
    expect(result.status).toBe(201);
    expect(result.data.code).toBe("CHECKIN_SUCCESS");

    const updated = await prisma.ticket.findUniqueOrThrow({ where: { id: ticket.id } });
    expect(updated.status).toBe("CHECKED_IN");
    expect(updated.checkedInAt).not.toBeNull();

    const logs = await prisma.checkinLog.findMany({ where: { ticketId: ticket.id } });
    expect(logs).toHaveLength(1);
    expect(logs[0].scannedBy).toBe(staff.userId);
    expect(logs[0].syncStatus).toBe("SYNCED");
  });

  it("rejects a second scan with 409 ALREADY_CHECKED_IN", async () => {
    const buyer = await registerAttendee(app);
    const staff = await registerStaff(app);
    const { ticket } = await issueTicket(buyer.token);
    const qr = await getQrToken(buyer.token, ticket.id);

    expect((await scan(staff.token, qr.data.qrToken)).status).toBe(201);
    const second = await scan(staff.token, qr.data.qrToken);
    expect(second.status).toBe(409);
    expect(second.data.code).toBe("ALREADY_CHECKED_IN");
  });

  it("accepts exactly one of two concurrent scans", async () => {
    const buyer = await registerAttendee(app);
    const staff = await registerStaff(app);
    const { ticket } = await issueTicket(buyer.token);
    const qr = await getQrToken(buyer.token, ticket.id);

    const results = await Promise.all([
      scan(staff.token, qr.data.qrToken),
      scan(staff.token, qr.data.qrToken),
    ]);
    const statuses = results.map((result) => result.status).sort();
    expect(statuses).toEqual([201, 409]);
  });

  it("rejects tampered, expired and wrong-TOTP tokens", async () => {
    const buyer = await registerAttendee(app);
    const staff = await registerStaff(app);
    const { ticket } = await issueTicket(buyer.token);
    const qr = await getQrToken(buyer.token, ticket.id);

    const [, signature] = qr.data.qrToken.split(".");
    const tampered = Buffer.from(
      JSON.stringify({ tid: ticket.id, eid: "other-event", code: "123456", iat: Date.now() / 1000 })
    ).toString("base64url");
    const tamperedResult = await scan(staff.token, `${tampered}.${signature}`);
    expect(tamperedResult.status).toBe(400);
    expect(tamperedResult.data.code).toBe("INVALID_QR_TOKEN");

    const expired = qrFor(deps, ticket, Date.now() - 31_000);
    const expiredResult = await scan(staff.token, expired);
    expect(expiredResult.status).toBe(400);
    expect(expiredResult.data.code).toBe("INVALID_QR_TOKEN");

    const now = Date.now();
    const realCode = generateTotp(ticket.qrSecret, now);
    const wrongCode = realCode === "000000" ? "111111" : "000000";
    const wrongTotp = signQrToken(
      { tid: ticket.id, eid: ticket.eventId, code: wrongCode, iat: Math.floor(now / 1000) },
      deps.keys.privateKey
    );
    const wrongResult = await scan(staff.token, wrongTotp);
    expect(wrongResult.status).toBe(400);
    expect(wrongResult.data.code).toBe("INVALID_QR_TOKEN");
  });

  it("rejects a valid QR token bound to another event", async () => {
    const buyer = await registerAttendee(app);
    const staff = await registerStaff(app);
    const { ticket } = await issueTicket(buyer.token);

    const token = qrFor(deps, { ...ticket, eventId: "another-event" }, Date.now());
    const result = await scan(staff.token, token);

    expect(result.status).toBe(400);
    expect(result.data.code).toBe("INVALID_QR_TOKEN");
  });

  it("rejects a valid QR token whose order is not confirmed", async () => {
    const buyer = await registerAttendee(app);
    const staff = await registerStaff(app);
    const { ticket, order } = await issueTicket(buyer.token);
    await prisma.order.update({ where: { id: order.id }, data: { status: "FAILED" } });

    const result = await scan(staff.token, qrFor(deps, ticket, Date.now()));
    expect(result.status).toBe(409);
    expect(result.data.code).toBe("ORDER_NOT_CONFIRMED");
  });

  it("rejects a valid QR token for a cancelled ticket", async () => {
    const buyer = await registerAttendee(app);
    const staff = await registerStaff(app);
    const { ticket } = await issueTicket(buyer.token);
    await prisma.ticket.update({ where: { id: ticket.id }, data: { status: "CANCELLED" } });

    const result = await scan(staff.token, qrFor(deps, ticket, Date.now()));
    expect(result.status).toBe(400);
    expect(result.data.code).toBe("INVALID_TICKET_STATUS");
  });

  it("requires a staff or organizer role", async () => {
    const buyer = await registerAttendee(app);
    const { ticket } = await issueTicket(buyer.token);
    const qr = await getQrToken(buyer.token, ticket.id);

    const result = await scan(buyer.token, qr.data.qrToken);
    expect(result.status).toBe(403);
    expect(result.data.code).toBe("FORBIDDEN");
  });
});

describe("ticket access", () => {
  it("lists only the caller's tickets without leaking QR secrets", async () => {
    const buyer = await registerAttendee(app);
    const other = await registerAttendee(app);
    const { ticket } = await issueTicket(buyer.token);
    await issueTicket(other.token);

    const mine = await call(app, "/api/tickets/my", { token: buyer.token });
    expect(mine.status).toBe(200);
    expect(mine.data.tickets).toHaveLength(1);
    expect(mine.data.tickets[0].id).toBe(ticket.id);
    expect(mine.data.tickets[0].qrSecret).toBeUndefined();

    // `/api/tickets` is the staff list now; attendees must use `/api/tickets/my`.
    const staffOnly = await call(app, `/api/tickets?eventId=${ticket.eventId}`, {
      token: buyer.token,
    });
    expect(staffOnly.status).toBe(403);
  });

  it("only lets the owner or staff read a QR token", async () => {
    const buyer = await registerAttendee(app);
    const other = await registerAttendee(app);
    const staff = await registerStaff(app);
    const { ticket } = await issueTicket(buyer.token);

    expect((await getQrToken(buyer.token, ticket.id)).status).toBe(200);
    expect((await getQrToken(other.token, ticket.id)).status).toBe(403);
    expect((await getQrToken(staff.token, ticket.id)).status).toBe(200);
  });

  it("refuses QR tokens for cancelled tickets", async () => {
    const buyer = await registerAttendee(app);
    const { ticket } = await issueTicket(buyer.token);
    await prisma.ticket.update({ where: { id: ticket.id }, data: { status: "CANCELLED" } });

    const result = await getQrToken(buyer.token, ticket.id);
    expect(result.status).toBe(409);
    expect(result.data.code).toBe("TICKET_CANCELLED");
  });

  it("refuses QR tokens while the order is not confirmed", async () => {
    const buyer = await registerAttendee(app);
    const { ticket, order } = await issueTicket(buyer.token);
    await prisma.order.update({ where: { id: order.id }, data: { status: "FAILED" } });

    const result = await getQrToken(buyer.token, ticket.id);
    expect(result.status).toBe(409);
    expect(result.data.code).toBe("ORDER_NOT_CONFIRMED");
  });

  it("returns 404 for an unknown ticket", async () => {
    const buyer = await registerAttendee(app);

    const result = await getQrToken(buyer.token, crypto.randomUUID());
    expect(result.status).toBe(404);
    expect(result.data.code).toBe("TICKET_NOT_FOUND");
  });
});

describe("offline check-in sync", () => {
  function signedOfflineToken(ticket: { id: string; eventId: string; qrSecret: string }, scannedAtMs: number) {
    return signQrToken(
      {
        tid: ticket.id,
        eid: ticket.eventId,
        code: generateTotp(ticket.qrSecret, scannedAtMs),
        iat: Math.floor(scannedAtMs / 1000),
      },
      deps.keys.privateKey
    );
  }

  it("verifies a signed token at the physical scan time", async () => {
    const buyer = await registerAttendee(app);
    const staff = await registerStaff(app);
    const { ticket } = await issueTicket(buyer.token);
    const scannedAt = Date.now() - 120_000;

    const valid = await call(app, "/api/checkins/sync-offline", {
      method: "POST",
      token: staff.token,
      body: {
        eventId: ticket.eventId,
        logs: [
          {
            ticketId: ticket.id,
            scannedAt: new Date(scannedAt).toISOString(),
            deviceId: "gate-1",
            qrToken: signedOfflineToken(ticket, scannedAt),
          },
        ],
      },
    });
    expect(valid.status).toBe(200);
    expect(valid.data.synced).toBe(1);

    const stored = await prisma.ticket.findUniqueOrThrow({ where: { id: ticket.id } });
    expect(stored.status).toBe("CHECKED_IN");
    expect(stored.checkedInAt?.getTime()).toBe(scannedAt);
  });

  it("rejects a tampered token and a token for another ticket", async () => {
    const buyer = await registerAttendee(app);
    const staff = await registerStaff(app);
    const { ticket } = await issueTicket(buyer.token);
    const scannedAt = Date.now() - 60_000;
    const token = signedOfflineToken(ticket, scannedAt);

    // Flip a byte inside the signature, not the final base64 character: the
    // last character can change only padding bits and still decode identically.
    const tamperAt = token.length - 10;
    const tamperedToken = `${token.slice(0, tamperAt)}${token[tamperAt] === "A" ? "B" : "A"}${token.slice(tamperAt + 1)}`;
    const tampered = await call(app, "/api/checkins/sync-offline", {
      method: "POST",
      token: staff.token,
      body: {
        eventId: ticket.eventId,
        logs: [
          {
            ticketId: ticket.id,
            scannedAt: new Date(scannedAt).toISOString(),
            deviceId: "gate-1",
            qrToken: tamperedToken,
          },
        ],
      },
    });
    expect(tampered.status).toBe(200);
    expect(tampered.data.results[0]).toMatchObject({
      status: "ERROR",
      reason: "INVALID_QR_TOKEN",
    });

    const otherToken = await call(app, "/api/checkins/sync-offline", {
      method: "POST",
      token: staff.token,
      body: {
        eventId: ticket.eventId,
        logs: [
          {
            ticketId: ticket.id,
            scannedAt: new Date(scannedAt).toISOString(),
            deviceId: "gate-1",
            qrToken: signQrToken(
              {
                tid: crypto.randomUUID(),
                eid: ticket.eventId,
                code: generateTotp(ticket.qrSecret, scannedAt),
                iat: Math.floor(scannedAt / 1000),
              },
              deps.keys.privateKey
            ),
          },
        ],
      },
    });
    expect(otherToken.data.results[0]).toMatchObject({
      status: "ERROR",
      reason: "QR_TICKET_MISMATCH",
    });

    const stored = await prisma.ticket.findUniqueOrThrow({ where: { id: ticket.id } });
    expect(stored.status).toBe("PAID");
  });

  it("publishes the public key without leaking the private key", async () => {
    const result = await call(app, "/api/qr/public-key");
    expect(result.status).toBe(200);
    expect(result.data.publicKey).toContain("BEGIN PUBLIC KEY");
    expect(result.data.publicKey).not.toContain("PRIVATE");
    expect(result.data.kid).toBeString();
  });

  it("applies scans chronologically and reports the later scan as a conflict", async () => {
    const buyer = await registerAttendee(app);
    const staff = await registerStaff(app);
    const { ticket } = await issueTicket(buyer.token);

    const base = Date.now();
    const logs = [
      { ticketId: ticket.id, scannedAt: new Date(base + 5_000).toISOString(), deviceId: "gate-b" },
      { ticketId: ticket.id, scannedAt: new Date(base).toISOString(), deviceId: "gate-a" },
    ];

    const first = await call(app, "/api/checkins/sync-offline", {
      method: "POST",
      token: staff.token,
      body: { eventId: ticket.eventId, logs },
    });
    expect(first.status).toBe(200);
    expect(first.data.processed).toBe(2);
    expect(first.data.synced).toBe(1);
    expect(first.data.conflicts).toBe(1);
    expect(first.data.results.find((item: any) => item.status === "SYNCED").logId).toBeString();

    const replay = await call(app, "/api/checkins/sync-offline", {
      method: "POST",
      token: staff.token,
      body: { eventId: ticket.eventId, logs },
    });
    expect(replay.status).toBe(200);
    expect(replay.data.duplicates).toBe(2);
    expect(replay.data.synced).toBe(0);
  });

  it("adopts an earlier scan that arrives in a later batch", async () => {
    const buyer = await registerAttendee(app);
    const staff = await registerStaff(app);
    const { ticket } = await issueTicket(buyer.token);

    const base = Date.now();

    // A later scan reaches the server first (e.g. a gate that reconnected sooner).
    const later = await call(app, "/api/checkins/sync-offline", {
      method: "POST",
      token: staff.token,
      body: {
        eventId: ticket.eventId,
        logs: [
          {
            ticketId: ticket.id,
            scannedAt: new Date(base + 5_000).toISOString(),
            deviceId: "gate-late",
          },
        ],
      },
    });
    expect(later.status).toBe(200);
    expect(later.data.synced).toBe(1);

    // The physically earlier scan arrives afterwards and must win the timestamp.
    const earlier = await call(app, "/api/checkins/sync-offline", {
      method: "POST",
      token: staff.token,
      body: {
        eventId: ticket.eventId,
        logs: [
          {
            ticketId: ticket.id,
            scannedAt: new Date(base).toISOString(),
            deviceId: "gate-early",
          },
        ],
      },
    });
    expect(earlier.status).toBe(200);
    expect(earlier.data.conflicts).toBe(1);

    const stored = await prisma.ticket.findUniqueOrThrow({ where: { id: ticket.id } });
    expect(stored.checkedInAt?.getTime()).toBe(base);
  });

  it("rejects tickets from another event and timestamps from the future", async () => {
    const buyer = await registerAttendee(app);
    const staff = await registerStaff(app);
    const { ticket } = await issueTicket(buyer.token);

    const foreign = await call(app, "/api/checkins/sync-offline", {
      method: "POST",
      token: staff.token,
      body: {
        eventId: "another-event",
        logs: [{ ticketId: ticket.id, scannedAt: new Date().toISOString(), deviceId: "gate-x" }],
      },
    });
    expect(foreign.status).toBe(200);
    expect(foreign.data.results[0]).toMatchObject({
      status: "ERROR",
      reason: "EVENT_MISMATCH",
    });
    const untouched = await prisma.ticket.findUniqueOrThrow({ where: { id: ticket.id } });
    expect(untouched.status).toBe("PAID");

    const future = await call(app, "/api/checkins/sync-offline", {
      method: "POST",
      token: staff.token,
      body: {
        eventId: ticket.eventId,
        logs: [
          {
            ticketId: ticket.id,
            scannedAt: new Date(Date.now() + 24 * 60 * 60_000).toISOString(),
            deviceId: "gate-x",
          },
        ],
      },
    });
    expect(future.status).toBe(200);
    expect(future.data.results[0]).toMatchObject({
      status: "ERROR",
      reason: "INVALID_TIMESTAMP",
    });
  });

  it("reports unknown tickets and rejects non-staff callers", async () => {
    const staff = await registerStaff(app);
    const attendee = await registerAttendee(app);

    const unknown = await call(app, "/api/checkins/sync-offline", {
      method: "POST",
      token: staff.token,
      body: {
        eventId: "event-1",
        logs: [{ ticketId: crypto.randomUUID(), scannedAt: new Date().toISOString() }],
      },
    });
    expect(unknown.status).toBe(200);
    expect(unknown.data.results[0].status).toBe("ERROR");
    expect(unknown.data.results[0].reason).toBe("TICKET_NOT_FOUND");

    const invalidTime = await call(app, "/api/checkins/sync-offline", {
      method: "POST",
      token: staff.token,
      body: {
        eventId: "event-1",
        logs: [{ ticketId: crypto.randomUUID(), scannedAt: "not-a-date" }],
      },
    });
    expect(invalidTime.status).toBe(200);
    expect(invalidTime.data.results[0]).toMatchObject({
      status: "ERROR",
      reason: "INVALID_TIMESTAMP",
    });

    const forbidden = await call(app, "/api/checkins/sync-offline", {
      method: "POST",
      token: attendee.token,
      body: {
        eventId: "event-1",
        logs: [{ ticketId: crypto.randomUUID(), scannedAt: new Date().toISOString() }],
      },
    });
    expect(forbidden.status).toBe(403);
  });
});

describe("internal access verification", () => {
  function verifyAccess(userId: string, eventId: string, token = deps.internalToken) {
    return call(
      app,
      `/internal/tickets/verify-access?userId=${encodeURIComponent(userId)}&eventId=${encodeURIComponent(eventId)}`,
      { headers: { "x-service-token": token } }
    );
  }

  it("reports access only after check-in and requires the service token", async () => {
    const buyer = await registerAttendee(app);
    const staff = await registerStaff(app);
    const order = await buyTicket(app, buyer.token);
    const ticket = await prisma.ticket.findFirstOrThrow({ where: { orderId: order.id } });

    const before = await verifyAccess(buyer.userId, order.eventId);
    expect(before.status).toBe(200);
    expect(before.data.hasAccess).toBe(false);

    const qr = await getQrToken(buyer.token, ticket.id);
    await scan(staff.token, qr.data.qrToken);

    const after = await verifyAccess(buyer.userId, order.eventId);
    expect(after.status).toBe(200);
    expect(after.data.hasAccess).toBe(true);
    expect(after.data.ticketId).toBe(ticket.id);

    const unauthorized = await verifyAccess(buyer.userId, order.eventId, "wrong-token");
    expect(unauthorized.status).toBe(401);
    expect(unauthorized.data.code).toBe("UNAUTHORIZED_SERVICE");

    const invalid = await call(app, "/internal/tickets/verify-access", {
      headers: { "x-service-token": deps.internalToken },
    });
    expect(invalid.status).toBe(422);
  });
});

describe("event-scoped staff access", () => {
  async function issueFor(app: ReturnType<typeof makeTestApp>["app"], token: string) {
    const order = await buyTicket(app, token);
    const ticket = await prisma.ticket.findFirstOrThrow({ where: { orderId: order.id } });
    return ticket;
  }

  it("rejects an unassigned staff account before touching the ticket", async () => {
    const fake = new FakeEventClient();
    fake.accessAllowed = false;
    const { app: scoped } = makeTestApp({ eventClient: fake });
    const buyer = await registerAttendee(scoped);
    const staff = await registerStaff(scoped);
    const ticket = await issueFor(scoped, buyer.token);
    const qr = await call(scoped, `/api/tickets/${ticket.id}/qr-token`, { token: buyer.token });

    const result = await call(scoped, "/api/checkins", {
      method: "POST",
      token: staff.token,
      body: { qrToken: qr.data.qrToken, deviceId: "gate-1" },
    });

    expect(result.status).toBe(403);
    expect(result.data.code).toBe("EVENT_FORBIDDEN");
    const stored = await prisma.ticket.findUniqueOrThrow({ where: { id: ticket.id } });
    expect(stored.status).toBe("PAID");
    expect(fake.accessCalls).toHaveLength(1);
  });

  it("returns 503 instead of 403 when event access cannot be verified", async () => {
    const fake = new FakeEventClient();
    fake.accessError = new InfraError("event-service down");
    const { app: scoped } = makeTestApp({ eventClient: fake });
    const buyer = await registerAttendee(scoped);
    const staff = await registerStaff(scoped);
    const ticket = await issueFor(scoped, buyer.token);
    const qr = await call(scoped, `/api/tickets/${ticket.id}/qr-token`, { token: buyer.token });

    const result = await call(scoped, "/api/checkins", {
      method: "POST",
      token: staff.token,
      body: { qrToken: qr.data.qrToken, deviceId: "gate-1" },
    });

    expect(result.status).toBe(503);
    expect(result.data.code).toBe("EVENT_ACCESS_UNAVAILABLE");
    const stored = await prisma.ticket.findUniqueOrThrow({ where: { id: ticket.id } });
    expect(stored.status).toBe("PAID");
  });

  it("checks the batch scope once and mutates nothing when denied", async () => {
    const fake = new FakeEventClient();
    fake.accessAllowed = false;
    const { app: scoped } = makeTestApp({ eventClient: fake });
    const buyer = await registerAttendee(scoped);
    const staff = await registerStaff(scoped);
    const ticket = await issueFor(scoped, buyer.token);

    const result = await call(scoped, "/api/checkins/sync-offline", {
      method: "POST",
      token: staff.token,
      body: {
        eventId: ticket.eventId,
        logs: [
          { ticketId: ticket.id, scannedAt: new Date(Date.now() - 60_000).toISOString() },
          { ticketId: ticket.id, scannedAt: new Date(Date.now() - 30_000).toISOString() },
        ],
      },
    });

    expect(result.status).toBe(403);
    expect(fake.accessCalls).toHaveLength(1);
    const stored = await prisma.ticket.findUniqueOrThrow({ where: { id: ticket.id } });
    expect(stored.status).toBe("PAID");
    expect(await prisma.checkinLog.count({ where: { ticketId: ticket.id } })).toBe(0);
  });
});
