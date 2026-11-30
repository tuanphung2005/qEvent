import crypto from "node:crypto";
import { describe, expect, it } from "bun:test";
import { call, makeTestApp, registerAttendee, registerOrganizer, registerStaff } from "./helpers";

const { app } = makeTestApp();

function body(role: "HOST" | "STAFF" = "STAFF") {
  return {
    email: `member-${crypto.randomUUID()}@test.local`,
    password: "password123",
    fullName: "Event Crew",
    role,
  };
}

describe("organizer account creation", () => {
  it("creates a STAFF account without exposing credentials", async () => {
    const organizer = await registerOrganizer(app);
    const result = await call(app, "/api/users", {
      method: "POST",
      token: organizer.token,
      body: body("STAFF"),
    });

    expect(result.status).toBe(201);
    expect(result.data.user.role).toBe("STAFF");
    expect(result.data.user.passwordHash).toBeUndefined();
  });

  it("creates a HOST account", async () => {
    const organizer = await registerOrganizer(app);
    const result = await call(app, "/api/users", {
      method: "POST",
      token: organizer.token,
      body: body("HOST"),
    });
    expect(result.status).toBe(201);
    expect(result.data.user.role).toBe("HOST");
  });

  it("rejects STAFF and ATTENDEE callers", async () => {
    const staff = await registerStaff(app);
    const attendee = await registerAttendee(app);

    const staffResult = await call(app, "/api/users", {
      method: "POST",
      token: staff.token,
      body: body(),
    });
    const attendeeResult = await call(app, "/api/users", {
      method: "POST",
      token: attendee.token,
      body: body(),
    });
    expect(staffResult.status).toBe(403);
    expect(attendeeResult.status).toBe(403);
  });

  it("never creates an ORGANIZER from this endpoint", async () => {
    const organizer = await registerOrganizer(app);
    const result = await call(app, "/api/users", {
      method: "POST",
      token: organizer.token,
      body: { ...body(), role: "ORGANIZER" },
    });
    expect(result.status).toBe(422);
  });

  it("rejects a duplicate email with EMAIL_TAKEN", async () => {
    const organizer = await registerOrganizer(app);
    const input = body("HOST");
    const first = await call(app, "/api/users", {
      method: "POST",
      token: organizer.token,
      body: input,
    });
    const second = await call(app, "/api/users", {
      method: "POST",
      token: organizer.token,
      body: input,
    });
    expect(first.status).toBe(201);
    expect(second.status).toBe(409);
    expect(second.data.code).toBe("EMAIL_TAKEN");
  });
});
