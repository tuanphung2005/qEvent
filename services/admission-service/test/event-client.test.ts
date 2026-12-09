import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { HttpEventClient } from "../src/services/event-client";

type Call = { method: string; pathname: string; headers: Headers; body: string };

const calls: Call[] = [];
let server: ReturnType<typeof Bun.serve>;

beforeAll(() => {
  server = Bun.serve({
    port: 0,
    async fetch(request) {
      calls.push({
        method: request.method,
        pathname: new URL(request.url).pathname,
        headers: request.headers,
        body: await request.text(),
      });
      if (request.method === "DELETE") {
        if (new URL(request.url).pathname.startsWith("/internal/users/")) {
          return Response.json({ removed: 1 });
        }
        return Response.json({ status: "RELEASED" });
      }
      if (new URL(request.url).pathname.startsWith("/internal/users/")) {
        return Response.json({ assignments: [] });
      }
      return Response.json(
        { reservationId: "reservation-1", unitPrice: 25 },
        { status: 201 }
      );
    },
  });
});

afterAll(() => {
  server.stop(true);
});

describe("HttpEventClient", () => {
  it("reserves and releases through the internal event endpoints", async () => {
    const client = new HttpEventClient(
      `http://localhost:${server.port}`,
      "service-secret"
    );

    const created = await client.createReservation({
      operationId: "operation-1",
      eventId: "event-1",
      ticketTypeId: "ticket-type-1",
      quantity: 2,
    });
    expect(created.status).toBe(201);
    expect(created.body).toEqual({ reservationId: "reservation-1", unitPrice: 25 });

    const released = await client.releaseReservation("operation 1/2");
    expect(released.status).toBe(200);

    expect(calls[0].method).toBe("POST");
    expect(calls[0].pathname).toBe("/internal/reservations");
    expect(calls[0].headers.get("x-service-token")).toBe("service-secret");
    expect(calls[0].headers.get("content-type")).toContain("application/json");
    expect(JSON.parse(calls[0].body)).toEqual({
      operationId: "operation-1",
      eventId: "event-1",
      ticketTypeId: "ticket-type-1",
      quantity: 2,
    });

    expect(calls[1].method).toBe("DELETE");
    expect(calls[1].pathname).toBe("/internal/reservations/operation%201%2F2");
    expect(calls[1].headers.get("x-service-token")).toBe("service-secret");
  });

  it("reads and clears user assignments through internal endpoints", async () => {
    const client = new HttpEventClient(
      `http://localhost:${server.port}`,
      "service-secret"
    );

    const listed = await client.listUserAssignments("user 1/2");
    expect(listed.status).toBe(200);
    expect(listed.body).toEqual({ assignments: [] });

    const cleared = await client.clearUserAssignments("user 1/2");
    expect(cleared.status).toBe(200);
    expect(cleared.body).toEqual({ removed: 1 });

    expect(calls[2].method).toBe("GET");
    expect(calls[2].pathname).toBe("/internal/users/user%201%2F2/assignments");
    expect(calls[3].method).toBe("DELETE");
    expect(calls[3].pathname).toBe("/internal/users/user%201%2F2/assignments");
    expect(calls[3].headers.get("x-service-token")).toBe("service-secret");
  });
});
