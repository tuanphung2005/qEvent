import crypto from "node:crypto";
import { describe, expect, it } from "bun:test";
import { FakeEventClient, call, makeTestApp, prisma, registerOrganizer, registerStaff } from "./helpers";

const fake = new FakeEventClient();
const { app } = makeTestApp({ eventClient: fake });

async function createManagedUser(
  organizerToken: string,
  role: "HOST" | "STAFF" = "HOST"
): Promise<{ id: string; email: string }> {
  const result = await call(app, "/api/users", {
    method: "POST",
    token: organizerToken,
    body: {
      email: `managed-${crypto.randomUUID()}@test.local`,
      password: "password123",
      fullName: "Managed User",
      role,
    },
  });
  if (result.status !== 201) throw new Error(`create user failed: ${JSON.stringify(result.data)}`);
  return result.data.user;
}

describe("managed account assignment lookup", () => {
  it("returns event assignments for an organizer", async () => {
    const organizer = await registerOrganizer(app);
    const user = await createManagedUser(organizer.token);
    fake.assignmentBody = {
      assignments: [{ eventId: "event-1", eventName: "Launch Day", role: "HOST" }],
    };

    const result = await call(app, `/api/users/${user.id}/assignments`, { token: organizer.token });
    expect(result.status).toBe(200);
    expect(result.data.assignments).toEqual([
      { eventId: "event-1", eventName: "Launch Day", role: "HOST" },
    ]);
    expect(fake.assignmentCalls).toContain(user.id);
  });

  it("rejects non-organizers and non-managed accounts", async () => {
    const organizer = await registerOrganizer(app);
    const staff = await registerStaff(app);
    const user = await createManagedUser(organizer.token);

    expect((await call(app, `/api/users/${user.id}/assignments`, { token: staff.token })).status).toBe(
      403
    );

    const attendee = await prisma.user.findFirstOrThrow({ where: { role: "ATTENDEE" } });
    expect(
      (await call(app, `/api/users/${attendee.id}/assignments`, { token: organizer.token })).status
    ).toBe(403);
  });

  it("returns 503 when the event service cannot be reached", async () => {
    const organizer = await registerOrganizer(app);
    const user = await createManagedUser(organizer.token);
    fake.assignmentStatus = 503;

    const result = await call(app, `/api/users/${user.id}/assignments`, { token: organizer.token });
    expect(result.status).toBe(503);
    expect(result.data.code).toBe("USER_ASSIGNMENTS_UNAVAILABLE");
    fake.assignmentStatus = 200;
  });
});

describe("managed account deletion", () => {
  it("clears assignments and deletes a HOST", async () => {
    const organizer = await registerOrganizer(app);
    const user = await createManagedUser(organizer.token);

    const result = await call(app, `/api/users/${user.id}`, {
      method: "DELETE",
      token: organizer.token,
    });
    expect(result.status).toBe(204);
    expect(fake.clearAssignmentCalls).toContain(user.id);
    expect(await prisma.user.findUnique({ where: { id: user.id } })).toBeNull();
  });

  it("refuses to delete organizers and other roles", async () => {
    const organizer = await registerOrganizer(app);
    const staff = await registerStaff(app);
    const attendee = await prisma.user.findFirstOrThrow({ where: { role: "ATTENDEE" } });

    expect(
      (await call(app, `/api/users/${organizer.userId}`, { method: "DELETE", token: organizer.token }))
        .status
    ).toBe(403);
    expect(
      (await call(app, `/api/users/${attendee.id}`, { method: "DELETE", token: organizer.token }))
        .status
    ).toBe(403);
    expect(
      (await call(app, `/api/users/${organizer.userId}`, { method: "DELETE", token: staff.token })).status
    ).toBe(403);
  });

  it("keeps accounts that own orders or tickets", async () => {
    const organizer = await registerOrganizer(app);
    const user = await createManagedUser(organizer.token);
    await prisma.order.create({
      data: {
        userId: user.id,
        eventId: "event-1",
        ticketTypeId: "ticket-type-1",
        idempotencyKey: crypto.randomUUID(),
        operationId: crypto.randomUUID(),
        status: "CONFIRMED",
        quantity: 1,
        totalAmount: 25,
      },
    });

    const result = await call(app, `/api/users/${user.id}`, {
      method: "DELETE",
      token: organizer.token,
    });
    expect(result.status).toBe(409);
    expect(result.data.code).toBe("USER_HAS_ACTIVITY");
    expect(await prisma.user.findUnique({ where: { id: user.id } })).not.toBeNull();
  });

  it("does not delete the account when assignments cannot be cleared", async () => {
    const organizer = await registerOrganizer(app);
    const user = await createManagedUser(organizer.token);
    fake.clearAssignmentStatus = 503;

    const result = await call(app, `/api/users/${user.id}`, {
      method: "DELETE",
      token: organizer.token,
    });
    expect(result.status).toBe(503);
    expect(result.data.code).toBe("USER_ASSIGNMENTS_UNAVAILABLE");
    expect(await prisma.user.findUnique({ where: { id: user.id } })).not.toBeNull();
    fake.clearAssignmentStatus = 200;
  });

  it("returns 404 for an unknown account", async () => {
    const organizer = await registerOrganizer(app);
    const result = await call(app, `/api/users/${crypto.randomUUID()}`, {
      method: "DELETE",
      token: organizer.token,
    });
    expect(result.status).toBe(404);
    expect(result.data.code).toBe("USER_NOT_FOUND");
  });
});
