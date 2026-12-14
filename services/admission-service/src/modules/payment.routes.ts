import { Elysia, t } from "elysia";
import type { Deps } from "../deps";
import { createJwtAuth, deriveCurrentUser } from "../lib/auth";
import { fail } from "../lib/http";
import { serializeOrder } from "../services/order.service";
import { handleIpn, serializePayment } from "../services/payment.service";

const transactionParams = t.Object({ transactionId: t.String({ minLength: 1 }) });

export function paymentRoutes(deps: Deps, secret: string) {
  return new Elysia({ prefix: "/api", tags: ["payments"] })
    .use(createJwtAuth(secret))
    .derive(deriveCurrentUser)
    .get("/payments/providers", () => ({
      providers: Object.keys(deps.payments),
    }))
    .get(
      "/payments/transactions/:transactionId",
      async ({ params, currentUser, set }) => {
        if (!currentUser) {
          return fail(set, 401, "UNAUTHORIZED", "Authentication is required");
        }
        const transaction = await deps.prisma.paymentTransaction.findUnique({
          where: { id: params.transactionId },
          include: { order: { include: { tickets: true } } },
        });
        if (!transaction || transaction.order.userId !== currentUser.id) {
          return fail(set, 404, "PAYMENT_NOT_FOUND", "Payment transaction was not found");
        }
        return {
          order: serializeOrder(transaction.order),
          payment: serializePayment(transaction, transaction.order.expiresAt),
        };
      },
      { params: transactionParams }
    )
    // PayOS calls this webhook with POST JSON and expects a 2xx.
    .post("/payments/payos/webhook", async ({ body, set }) => {
      const gateway = deps.payments.PAYOS;
      if (!gateway) {
        set.status = 404;
        return { code: "PROVIDER_NOT_CONFIGURED", message: "Payment provider is not configured" };
      }
      const ipn = gateway.parseIpn({ body });
      if (!ipn) {
        set.status = 400;
        return { code: "INVALID_SIGNATURE", message: "Payment signature is invalid" };
      }
      const result = await handleIpn(deps, ipn);
      const response = gateway.ipnResponse(result);
      set.status = response.status as typeof set.status;
      return response.body;
    })
    // MoMo calls the IPN URL with POST JSON and does not depend on the reply.
    .post("/payments/momo/ipn", async ({ body, set }) => {
      const gateway = deps.payments.MOMO;
      if (!gateway) {
        set.status = 404;
        return { code: "PROVIDER_NOT_CONFIGURED", message: "Payment provider is not configured" };
      }
      const ipn = gateway.parseIpn({ body });
      if (!ipn) {
        set.status = 400;
        return { code: "INVALID_SIGNATURE", message: "Payment signature is invalid" };
      }
      const result = await handleIpn(deps, ipn);
      const response = gateway.ipnResponse(result);
      set.status = response.status as typeof set.status;
      return response.body;
    });
}
