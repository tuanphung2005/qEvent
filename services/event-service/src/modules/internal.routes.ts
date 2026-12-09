import { Elysia, t } from "elysia";
import type { Deps } from "../deps";
import { requireServiceToken } from "../lib/auth";
import { getInternalEvent, getInternalSession, canAccessEvent, clearUserAssignments, listUserAssignments } from "../services/event.service";
import { createReservation, releaseReservation } from "../services/reservation.service";

const reservationBody = t.Object({
  operationId: t.String({ minLength: 1 }),
  eventId: t.String({ minLength: 1 }),
  ticketTypeId: t.String({ minLength: 1 }),
  quantity: t.Integer({ minimum: 1 }),
});

const operationParams = t.Object({ operationId: t.String({ minLength: 1 }) });
const idParams = t.Object({ id: t.String({ minLength: 1 }) });
const userParams = t.Object({ userId: t.String({ minLength: 1 }) });

export function internalRoutes(deps: Deps) {
  return new Elysia({ tags: ["internal"] })
    .post(
      "/internal/reservations",
      async ({ body, headers, set }) => {
        const denied = requireServiceToken(headers, set, deps.internalToken);
        if (denied) return denied;
        const result = await createReservation(deps, body);
        set.status = result.status;
        return result.body;
      },
      { body: reservationBody }
    )
    .delete(
      "/internal/reservations/:operationId",
      async ({ headers, params, set }) => {
        const denied = requireServiceToken(headers, set, deps.internalToken);
        if (denied) return denied;
        const result = await releaseReservation(deps, params.operationId);
        set.status = result.status;
        return result.body;
      },
      { params: operationParams }
    )
    .get(
      "/internal/events/:id",
      async ({ headers, params, set }) => {
        const denied = requireServiceToken(headers, set, deps.internalToken);
        if (denied) return denied;
        const result = await getInternalEvent(deps, params.id);
        set.status = result.status;
        return result.body;
      },
      { params: idParams }
    )
    .get(
      "/internal/events/:id/access",
      async ({ headers, params, query, set }) => {
        const denied = requireServiceToken(headers, set, deps.internalToken);
        if (denied) return denied;
        const event = await deps.prisma.event.findUnique({
          where: { id: params.id },
          select: { id: true },
        });
        if (!event) {
          set.status = 404;
          return { code: "EVENT_NOT_FOUND", message: "Event was not found" };
        }
        const allowed = await canAccessEvent(deps, params.id, query.userId, query.role);
        return { eventId: params.id, userId: query.userId, role: query.role, allowed };
      },
      {
        params: idParams,
        query: t.Object({
          userId: t.String({ minLength: 1 }),
          role: t.String({ minLength: 1 }),
        }),
      }
    )
    .get(
      "/internal/sessions/:id",
      async ({ headers, params, query, set }) => {
        const denied = requireServiceToken(headers, set, deps.internalToken);
        if (denied) return denied;
        const result = await getInternalSession(deps, params.id, query.userId);
        set.status = result.status;
        return result.body;
      },
      {
        params: idParams,
        query: t.Object({ userId: t.Optional(t.String({ minLength: 1 })) }),
      }
    )
    .get(
      "/internal/users/:userId/assignments",
      async ({ headers, params, set }) => {
        const denied = requireServiceToken(headers, set, deps.internalToken);
        if (denied) return denied;
        const result = await listUserAssignments(deps, params.userId);
        set.status = result.status;
        return result.body;
      },
      { params: userParams }
    )
    .delete(
      "/internal/users/:userId/assignments",
      async ({ headers, params, set }) => {
        const denied = requireServiceToken(headers, set, deps.internalToken);
        if (denied) return denied;
        const result = await clearUserAssignments(deps, params.userId);
        set.status = result.status;
        return result.body;
      },
      { params: userParams }
    );
}
