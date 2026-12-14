import { describe, expect, it } from "bun:test";
import {
  FakeEventClient,
  call,
  makeTestApp,
  prisma,
  registerAttendee,
  registerOrganizer,
  registerStaff,
} from "./helpers";

const EVENT_ID = "event-1";
const TICKET_TYPE_ID = "ticket-type-1";

function eventBody(price = 0) {
  return {
    event: {
      id: EVENT_ID,
      name: "Invite Night",
      venue: "Main Hall",
      startTime: new Date(Date.now() + 86_400_000).toISOString(),
      endTime: new Date(Date.now() + 90_000_000).toISOString(),
      status: "PUBLISHED",
      ticketTypes: [{ id: TICKET_TYPE_ID, name: "Khách mời", price }],
    },
  };
}

function makeInviteApp(price = 0) {
  const fake = new FakeEventClient(() => ({ status: 201, body: { unitPrice: price } }));
  fake.eventBody = eventBody(price);
  return { fake, ...makeTestApp({ eventClient: fake }) };
}

async function createInvite(
  app: ReturnType<typeof makeTestApp>["app"],
  token: string,
  overrides: Record<string, unknown> = {}
) {
  return call(app, "/api/invites", {
    method: "POST",
    token,
    body: { eventId: EVENT_ID, ticketTypeId: TICKET_TYPE_ID, ...overrides },
  });
}

describe("invite creation", () => {
  it("returns the raw code and stores it with a hash for lookup", async () => {
    const { app } = makeInviteApp();
    const organizer = await registerOrganizer(app);
    const result = await createInvite(app, organizer.token, { maxUses: 5, label: "Khách BTC" });

    expect(result.status).toBe(201);
    expect(result.data.code).toBeString();
    expect(result.data.invite.status).toBe("ACTIVE");
    expect(result.data.invite.remainingUses).toBe(5);
    expect(result.data.invite.code).toBe(result.data.code);

    const stored = await prisma.eventInvite.findUniqueOrThrow({
      where: { id: result.data.invite.id },
    });
    expect(stored.code).toBe(result.data.code);
    expect(stored.codeHash).not.toBe(result.data.code);
    expect(stored.codeHash).toHaveLength(64);
  });

  it("lists the raw code back to organizers", async () => {
    const { app } = makeInviteApp();
    const organizer = await registerOrganizer(app);
    const created = await createInvite(app, organizer.token);

    const list = await call(app, `/api/invites?eventId=${EVENT_ID}`, {
      token: organizer.token,
    });
    expect(list.status).toBe(200);
    expect(list.data.invites[0].code).toBe(created.data.code);
  });

  it("rejects a paid ticket type", async () => {
    const { app } = makeInviteApp(25);
    const organizer = await registerOrganizer(app);
    const result = await createInvite(app, organizer.token);
    expect(result.status).toBe(422);
    expect(result.data.code).toBe("FREE_TICKET_TYPE_REQUIRED");
  });

  it("lets an assigned staff account create an invite", async () => {
    const { app } = makeInviteApp();
    const staff = await registerStaff(app);
    const result = await createInvite(app, staff.token);
    expect(result.status).toBe(201);
  });

  it("rejects an unassigned staff account", async () => {
    const { app, fake } = makeInviteApp();
    fake.accessAllowed = false;
    const staff = await registerStaff(app);
    const result = await createInvite(app, staff.token);
    expect(result.status).toBe(403);
    expect(result.data.code).toBe("EVENT_FORBIDDEN");
  });
});

describe("invite preview and redemption", () => {
  it("previews publicly without attendee data or the raw code", async () => {
    const { app } = makeInviteApp();
    const organizer = await registerOrganizer(app);
    const created = await createInvite(app, organizer.token);

    const preview = await call(app, `/api/invites/${created.data.code}`);
    expect(preview.status).toBe(200);
    expect(preview.data.event.name).toBe("Invite Night");
    expect(preview.data.invite.ticketTypeName).toBe("Khách mời");
    expect(JSON.stringify(preview.data)).not.toContain(created.data.code);
  });

  it("issues exactly one free ticket and a usable QR", async () => {
    const { app } = makeInviteApp();
    const organizer = await registerOrganizer(app);
    const attendee = await registerAttendee(app);
    const created = await createInvite(app, organizer.token);

    const redeemed = await call(app, `/api/invites/${created.data.code}/redeem`, {
      method: "POST",
      token: attendee.token,
    });
    expect(redeemed.status).toBe(201);
    expect(redeemed.data.alreadyRedeemed).toBe(false);
    expect(redeemed.data.ticket.id).toBeString();

    const stored = await prisma.order.findFirstOrThrow({
      where: { userId: attendee.userId, eventId: EVENT_ID, source: "INVITE" },
    });
    expect(stored.totalAmount).toBe(0);
    const invite = await prisma.eventInvite.findUniqueOrThrow({
      where: { id: created.data.invite.id },
    });
    expect(invite.usedCount).toBe(1);

    const qr = await call(app, `/api/tickets/${redeemed.data.ticket.id}/qr-token`, {
      token: attendee.token,
    });
    expect(qr.status).toBe(200);
    expect(qr.data.qrToken).toBeString();
  });

  it("returns the same ticket when the same attendee redeems twice", async () => {
    const { app, fake } = makeInviteApp();
    const organizer = await registerOrganizer(app);
    const attendee = await registerAttendee(app);
    const created = await createInvite(app, organizer.token, { maxUses: 3 });

    const first = await call(app, `/api/invites/${created.data.code}/redeem`, {
      method: "POST",
      token: attendee.token,
    });
    const second = await call(app, `/api/invites/${created.data.code}/redeem`, {
      method: "POST",
      token: attendee.token,
    });

    expect(first.status).toBe(201);
    expect(second.status).toBe(200);
    expect(second.data.alreadyRedeemed).toBe(true);
    expect(second.data.ticket.id).toBe(first.data.ticket.id);
    expect(fake.createCalls).toHaveLength(1);
  });

  it("refuses an exhausted invite and leaves exactly one ticket", async () => {
    const { app, fake } = makeInviteApp();
    const organizer = await registerOrganizer(app);
    const firstBuyer = await registerAttendee(app);
    const secondBuyer = await registerAttendee(app);
    const created = await createInvite(app, organizer.token, { maxUses: 1 });

    const [first, second] = await Promise.all([
      call(app, `/api/invites/${created.data.code}/redeem`, {
        method: "POST",
        token: firstBuyer.token,
      }),
      call(app, `/api/invites/${created.data.code}/redeem`, {
        method: "POST",
        token: secondBuyer.token,
      }),
    ]);

    const statuses = [first.status, second.status].sort();
    expect(statuses[0]).toBe(201);
    expect([409, 410]).toContain(statuses[1]);
    expect(
      await prisma.inviteRedemption.count({ where: { inviteId: created.data.invite.id } })
    ).toBe(1);
    expect(fake.releaseCalls.length).toBeLessThanOrEqual(1);
  });

  it("honours revocation and expiry", async () => {
    const { app } = makeInviteApp();
    const organizer = await registerOrganizer(app);
    const attendee = await registerAttendee(app);

    const revoked = await createInvite(app, organizer.token);
    await call(app, `/api/invites/${revoked.data.invite.id}`, {
      method: "DELETE",
      token: organizer.token,
    });
    const revokedPreview = await call(app, `/api/invites/${revoked.data.code}`);
    expect(revokedPreview.status).toBe(410);
    expect(revokedPreview.data.code).toBe("INVITE_REVOKED");

    const expired = await createInvite(app, organizer.token);
    await prisma.eventInvite.update({
      where: { id: expired.data.invite.id },
      data: { expiresAt: new Date(Date.now() - 60_000) },
    });
    const expiredRedeem = await call(app, `/api/invites/${expired.data.code}/redeem`, {
      method: "POST",
      token: attendee.token,
    });
    expect(expiredRedeem.status).toBe(410);
    expect(expiredRedeem.data.code).toBe("INVITE_EXPIRED");
  });

  it("rejects non-attendee redemption", async () => {
    const { app } = makeInviteApp();
    const organizer = await registerOrganizer(app);
    const created = await createInvite(app, organizer.token);
    const result = await call(app, `/api/invites/${created.data.code}/redeem`, {
      method: "POST",
      token: organizer.token,
    });
    expect(result.status).toBe(403);
    expect(result.data.code).toBe("ATTENDEE_REQUIRED");
  });
});
