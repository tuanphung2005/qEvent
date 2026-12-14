import { Elysia, t } from "elysia";
import type { Deps } from "../deps";
import { requireOrganizer } from "../lib/auth";
import {
  addRoom,
  addSession,
  addTicketType,
  assignEventHost,
  assignEventStaff,
  createEvent,
  deleteEvent,
  getEvent,
  listEventHosts,
  listEventStaff,
  listEvents,
  listPublicEvents,
  unassignEventHost,
  unassignEventStaff,
  updateEvent,
  updateRoom,
  updateSession,
  updateTicketType,
} from "../services/event.service";

const time = t.String({ minLength: 1 });
const nullableTime = t.Optional(t.Union([time, t.Null()]));
const eventStatus = t.Union([
  t.Literal("DRAFT"),
  t.Literal("PUBLISHED"),
  t.Literal("SALES_CLOSED"),
]);

const roomSchema = t.Object({ name: t.String({ minLength: 1 }), capacity: t.Integer({ minimum: 1 }) });

const sessionSchema = t.Object({
  title: t.String({ minLength: 1 }),
  speaker: t.String({ minLength: 1 }),
  startTime: time,
  endTime: time,
  isLive: t.Optional(t.Boolean()),
});

const ticketTypeSchema = t.Object({
  name: t.String({ minLength: 1 }),
  price: t.Number({ minimum: 0 }),
  quota: t.Integer({ minimum: 1 }),
});

const eventBody = t.Object({
  name: t.String({ minLength: 1 }),
  venue: t.String({ minLength: 1 }),
  startTime: time,
  endTime: time,
  maxCapacity: t.Integer({ minimum: 1 }),
  status: t.Optional(eventStatus),
  salesStartAt: nullableTime,
  salesEndAt: nullableTime,
  rooms: t.Optional(t.Array(roomSchema)),
  sessions: t.Optional(t.Array(sessionSchema)),
  ticketTypes: t.Optional(t.Array(ticketTypeSchema)),
});

const eventUpdateBody = t.Object({
  name: t.Optional(t.String({ minLength: 1 })),
  venue: t.Optional(t.String({ minLength: 1 })),
  startTime: t.Optional(time),
  endTime: t.Optional(time),
  maxCapacity: t.Optional(t.Integer({ minimum: 1 })),
  status: t.Optional(eventStatus),
  salesStartAt: nullableTime,
  salesEndAt: nullableTime,
});

const idParams = t.Object({ id: t.String({ minLength: 1 }) });

const roomUpdateBody = t.Object({
  name: t.Optional(t.String({ minLength: 1 })),
  capacity: t.Optional(t.Integer({ minimum: 1 })),
});

const sessionUpdateBody = t.Object({
  title: t.Optional(t.String({ minLength: 1 })),
  speaker: t.Optional(t.String({ minLength: 1 })),
  startTime: t.Optional(time),
  endTime: t.Optional(time),
  isLive: t.Optional(t.Boolean()),
});

const ticketTypeUpdateBody = t.Object({
  name: t.Optional(t.String({ minLength: 1 })),
  price: t.Optional(t.Number({ minimum: 0 })),
  quota: t.Optional(t.Integer({ minimum: 1 })),
});

export function eventRoutes(deps: Deps) {
  const viewer = (headers: Record<string, string | undefined>) => {
    const role = headers["x-user-role"];
    const userId = headers["x-user-id"];
    return role === "HOST" || role === "STAFF" || role === "ORGANIZER"
      ? { role, userId: userId ?? "__missing__" }
      : {};
  };

  return new Elysia({ tags: ["events"] })
    .get("/api/public/events", async () => ({
      events: await listPublicEvents(deps),
    }))
    .get("/api/events", async ({ headers }) => ({
      events: await listEvents(deps, viewer(headers)),
    }))
    .get(
      "/api/events/:id",
      async ({ params, headers, set }) => {
        const result = await getEvent(deps, params.id, viewer(headers));
        set.status = result.status;
        return result.body;
      },
      { params: idParams }
    )
    .post(
      "/api/events",
      async ({ body, headers, set }) => {
        const denied = requireOrganizer(headers, set);
        if (denied) return denied;
        const result = await createEvent(deps, body);
        set.status = result.status;
        return result.body;
      },
      { body: eventBody }
    )
    .patch(
      "/api/events/:id",
      async ({ body, headers, params, set }) => {
        const denied = requireOrganizer(headers, set);
        if (denied) return denied;
        const result = await updateEvent(deps, params.id, body);
        set.status = result.status;
        return result.body;
      },
      { body: eventUpdateBody, params: idParams }
    )
    .delete(
      "/api/events/:id",
      async ({ headers, params, set }) => {
        const denied = requireOrganizer(headers, set);
        if (denied) return denied;
        const result = await deleteEvent(deps, params.id);
        set.status = result.status;
        return result.body;
      },
      { params: idParams }
    )
    .patch(
      "/api/events/:id/rooms/:roomId",
      async ({ body, headers, params, set }) => {
        const denied = requireOrganizer(headers, set);
        if (denied) return denied;
        const result = await updateRoom(deps, params.id, params.roomId!, body);
        set.status = result.status;
        return result.body;
      },
      {
        body: roomUpdateBody,
        params: t.Object({
          id: t.String({ minLength: 1 }),
          roomId: t.String({ minLength: 1 }),
        }),
      }
    )
    .patch(
      "/api/events/:id/sessions/:sessionId",
      async ({ body, headers, params, set }) => {
        const denied = requireOrganizer(headers, set);
        if (denied) return denied;
        const result = await updateSession(deps, params.id, params.sessionId!, body);
        set.status = result.status;
        return result.body;
      },
      {
        body: sessionUpdateBody,
        params: t.Object({
          id: t.String({ minLength: 1 }),
          sessionId: t.String({ minLength: 1 }),
        }),
      }
    )
    .patch(
      "/api/events/:id/ticket-types/:ticketTypeId",
      async ({ body, headers, params, set }) => {
        const denied = requireOrganizer(headers, set);
        if (denied) return denied;
        const result = await updateTicketType(deps, params.id, params.ticketTypeId!, body);
        set.status = result.status;
        return result.body;
      },
      {
        body: ticketTypeUpdateBody,
        params: t.Object({
          id: t.String({ minLength: 1 }),
          ticketTypeId: t.String({ minLength: 1 }),
        }),
      }
    )
    .post(
      "/api/events/:id/rooms",
      async ({ body, headers, params, set }) => {
        const denied = requireOrganizer(headers, set);
        if (denied) return denied;
        const result = await addRoom(deps, params.id, body);
        set.status = result.status;
        return result.body;
      },
      { body: roomSchema, params: idParams }
    )
    .post(
      "/api/events/:id/sessions",
      async ({ body, headers, params, set }) => {
        const denied = requireOrganizer(headers, set);
        if (denied) return denied;
        const result = await addSession(deps, params.id, body);
        set.status = result.status;
        return result.body;
      },
      { body: sessionSchema, params: idParams }
    )
    .post(
      "/api/events/:id/ticket-types",
      async ({ body, headers, params, set }) => {
        const denied = requireOrganizer(headers, set);
        if (denied) return denied;
        const result = await addTicketType(deps, params.id, body);
        set.status = result.status;
        return result.body;
      },
      { body: ticketTypeSchema, params: idParams }
    )
    .get(
      "/api/events/:id/hosts",
      async ({ headers, params, set }) => {
        const denied = requireOrganizer(headers, set);
        if (denied) return denied;
        const result = await listEventHosts(deps, params.id);
        set.status = result.status;
        return result.body;
      },
      { params: idParams }
    )
    .put(
      "/api/events/:id/hosts/:userId",
      async ({ headers, params, set }) => {
        const denied = requireOrganizer(headers, set);
        if (denied) return denied;
        const result = await assignEventHost(deps, params.id, params.userId!);
        set.status = result.status;
        return result.body;
      },
      {
        params: t.Object({
          id: t.String({ minLength: 1 }),
          userId: t.String({ minLength: 1 }),
        }),
      }
    )
    .delete(
      "/api/events/:id/hosts/:userId",
      async ({ headers, params, set }) => {
        const denied = requireOrganizer(headers, set);
        if (denied) return denied;
        const result = await unassignEventHost(deps, params.id, params.userId!);
        set.status = result.status;
        return result.body;
      },
      {
        params: t.Object({
          id: t.String({ minLength: 1 }),
          userId: t.String({ minLength: 1 }),
        }),
      }
    )
    .get(
      "/api/events/:id/staff",
      async ({ headers, params, set }) => {
        const denied = requireOrganizer(headers, set);
        if (denied) return denied;
        const result = await listEventStaff(deps, params.id);
        set.status = result.status;
        return result.body;
      },
      { params: idParams }
    )
    .put(
      "/api/events/:id/staff/:userId",
      async ({ headers, params, set }) => {
        const denied = requireOrganizer(headers, set);
        if (denied) return denied;
        const result = await assignEventStaff(deps, params.id, params.userId!);
        set.status = result.status;
        return result.body;
      },
      {
        params: t.Object({
          id: t.String({ minLength: 1 }),
          userId: t.String({ minLength: 1 }),
        }),
      }
    )
    .delete(
      "/api/events/:id/staff/:userId",
      async ({ headers, params, set }) => {
        const denied = requireOrganizer(headers, set);
        if (denied) return denied;
        const result = await unassignEventStaff(deps, params.id, params.userId!);
        set.status = result.status;
        return result.body;
      },
      {
        params: t.Object({
          id: t.String({ minLength: 1 }),
          userId: t.String({ minLength: 1 }),
        }),
      }
    );
}
