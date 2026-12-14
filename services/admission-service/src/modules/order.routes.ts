import { Elysia, t } from "elysia";
import type { Deps } from "../deps";
import { createJwtAuth, deriveCurrentUser, isStaffOrOrganizer } from "../lib/auth";
import { fail } from "../lib/http";
import { pageSize } from "../lib/pagination";
import { eventAccessFailure } from "../services/event-access";
import {
  cancelOrder,
  approveRefund,
  quoteRefund,
  serializePayment,
  serializeTransaction,
} from "../services/payment.service";
import { isPaymentProvider } from "../services/payment-gateway";
import { listMyOrders, listOrders, placeOrder, serializeOrder } from "../services/order.service";

const refundBody = t.Optional(t.Object({ reason: t.Optional(t.String({ maxLength: 500 })) }));
const approveRefundBody = t.Optional(
  t.Object({
    reference: t.Optional(t.String({ maxLength: 120 })),
    note: t.Optional(t.String({ maxLength: 500 })),
  })
);
const attendeeSchema = t.Object({
  name: t.String({ minLength: 1, maxLength: 120 }),
  email: t.Optional(t.String({ format: "email", maxLength: 254 })),
});

export function orderRoutes(deps: Deps, secret: string) {
  return new Elysia({ prefix: "/api", tags: ["orders"] })
    .use(createJwtAuth(secret))
    .derive(deriveCurrentUser)
    .post(
      "/orders",
      async ({ body, headers, currentUser, set }) => {
        if (!currentUser) {
          return fail(set, 401, "UNAUTHORIZED", "Authentication is required");
        }

        const paymentMethod = body.paymentMethod;
        if (!paymentMethod) {
          return fail(
            set,
            422,
            "PAYMENT_METHOD_REQUIRED",
            "paymentMethod is required for ticket purchases"
          );
        }
        if (!isPaymentProvider(paymentMethod)) {
          return fail(
            set,
            422,
            "INVALID_PAYMENT_METHOD",
            "paymentMethod must be PAYOS or MOMO"
          );
        }
        if (!deps.payments[paymentMethod]) {
          return fail(
            set,
            503,
            "PAYMENT_PROVIDER_UNAVAILABLE",
            "The selected payment provider is not configured"
          );
        }
        const forwarded = headers["x-forwarded-for"];
        const rawIp = forwarded?.split(",")[0]?.trim() || headers["x-real-ip"] || "";
        const clientIp = rawIp && rawIp !== "unknown" ? rawIp : "127.0.0.1";
        const result = await placeOrder(deps, currentUser, headers["idempotency-key"], {
          eventId: body.eventId,
          ticketTypeId: body.ticketTypeId,
          quantity: body.quantity ?? 1,
          paymentMethod,
          attendees: body.attendees,
          clientIp,
        });

        set.status = result.status as typeof set.status;
        if (result.location) set.headers.location = result.location;
        return result.body;
      },
      {
        body: t.Object({
          eventId: t.String({ minLength: 1 }),
          ticketTypeId: t.String({ minLength: 1 }),
          quantity: t.Optional(t.Integer({ minimum: 1, maximum: 10 })),
          paymentMethod: t.Optional(t.String({ minLength: 1 })),
          attendees: t.Optional(t.Array(attendeeSchema, { maxItems: 10 })),
        }),
      }
    )
    .get(
      "/orders",
      async ({ query, currentUser, set }) => {
        if (!currentUser) {
          return fail(set, 401, "UNAUTHORIZED", "Authentication is required");
        }
        if (!isStaffOrOrganizer(currentUser)) {
          return fail(set, 403, "FORBIDDEN", "Staff or organizer role is required");
        }
        if (query.source && query.source !== "PURCHASE" && query.source !== "INVITE") {
          return fail(set, 422, "INVALID_SOURCE", "source must be PURCHASE or INVITE");
        }
        if (currentUser.role !== "ORGANIZER") {
          const denied = await eventAccessFailure(deps, currentUser, query.eventId);
          if (denied) {
            set.status = denied.status as typeof set.status;
            return denied.body;
          }
        }

        const result = await listOrders(deps, {
          eventId: query.eventId,
          status: query.status,
          source: query.source,
          q: query.q,
          cursor: query.cursor,
          limit: pageSize(query),
        });
        return result;
      },
      {
        query: t.Object({
          eventId: t.String({ minLength: 1 }),
          status: t.Optional(t.String({ minLength: 1 })),
          source: t.Optional(t.String({ minLength: 1 })),
          q: t.Optional(t.String({ minLength: 1, maxLength: 100 })),
          cursor: t.Optional(t.String({ minLength: 1 })),
          limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
        }),
      }
    )
    .get(
      "/orders/my",
      async ({ query, currentUser, set }) => {
        if (!currentUser) {
          return fail(set, 401, "UNAUTHORIZED", "Authentication is required");
        }
        return listMyOrders(deps, currentUser.id, {
          limit: pageSize(query),
          cursor: query.cursor,
        });
      },
      {
        query: t.Object({
          cursor: t.Optional(t.String({ minLength: 1 })),
          limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
        }),
      }
    )
    .get("/orders/:id", async ({ params, currentUser, set }) => {
      if (!currentUser) {
        return fail(set, 401, "UNAUTHORIZED", "Authentication is required");
      }

      const order = await deps.prisma.order.findUnique({
        where: { id: params.id },
        include: {
          tickets: true,
          user: { select: { id: true, email: true, fullName: true } },
          transactions: { orderBy: { createdAt: "desc" } },
        },
      });

      if (!order) {
        return fail(set, 404, "ORDER_NOT_FOUND", "Order was not found");
      }

      const privileged = currentUser.role === "STAFF" || currentUser.role === "ORGANIZER";
      if (!privileged && order.userId !== currentUser.id) {
        return fail(set, 404, "ORDER_NOT_FOUND", "Order was not found");
      }
      if (currentUser.role === "STAFF") {
        const denied = await eventAccessFailure(deps, currentUser, order.eventId);
        if (denied) {
          set.status = denied.status as typeof set.status;
          return denied.body;
        }
      }

      const latest = order.transactions[0];
      return {
        order: serializeOrder(order),
        ...(privileged ? { attendee: order.user } : {}),
        ...(privileged
          ? { transactions: order.transactions.map(serializeTransaction) }
          : { payment: latest ? serializePayment(latest, order.expiresAt) : null }),
      };
    })
    .get("/orders/:id/refund-quote", async ({ params, currentUser, set }) => {
      if (!currentUser) {
        return fail(set, 401, "UNAUTHORIZED", "Authentication is required");
      }
      const order = await deps.prisma.order.findUnique({
        where: { id: params.id },
        select: { userId: true },
      });
      if (!order || (order.userId !== currentUser.id && currentUser.role !== "ORGANIZER")) {
        return fail(set, 404, "ORDER_NOT_FOUND", "Order was not found");
      }
      const result = await quoteRefund(deps, params.id);
      set.status = result.status as typeof set.status;
      return result.body;
    })
    .post(
      "/orders/:id/cancel",
      async ({ params, body, currentUser, set }) => {
        if (!currentUser) {
          return fail(set, 401, "UNAUTHORIZED", "Authentication is required");
        }
        const order = await deps.prisma.order.findUnique({
          where: { id: params.id },
          select: { userId: true },
        });
        if (!order || (order.userId !== currentUser.id && currentUser.role !== "ORGANIZER")) {
          return fail(set, 404, "ORDER_NOT_FOUND", "Order was not found");
        }
        const result = await cancelOrder(deps, params.id, body?.reason);
        set.status = result.status as typeof set.status;
        return result.body;
      },
      { body: refundBody }
    )
    .post(
      "/orders/:id/approve-refund",
      async ({ params, body, currentUser, set }) => {
        if (!currentUser) {
          return fail(set, 401, "UNAUTHORIZED", "Authentication is required");
        }
        if (currentUser.role !== "ORGANIZER") {
          return fail(set, 403, "FORBIDDEN", "Organizer role is required");
        }
        const result = await approveRefund(deps, params.id, {
          reference: body?.reference,
          note: body?.note,
          approvedBy: currentUser.id,
        });
        set.status = result.status as typeof set.status;
        return result.body;
      },
      { body: approveRefundBody }
    );
}
