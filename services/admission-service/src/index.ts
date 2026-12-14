import { createApp } from "./app";
import { config } from "./config";
import { reconcileOnce } from "./services/order.service";
import { expirePendingPayments } from "./services/payment.service";

const { app, deps } = createApp();

const tick = () => {
  reconcileOnce(deps).catch((error) => {
    console.error("reconcile tick failed", error instanceof Error ? error.message : error);
  });
  expirePendingPayments(deps).catch((error) => {
    console.error("payment expiry tick failed", error instanceof Error ? error.message : error);
  });
};

const timer = setInterval(tick, config.reconcileIntervalMs);
timer.unref?.();

const shutdown = async () => {
  clearInterval(timer);
  await deps.prisma.$disconnect();
  process.exit(0);
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

app.listen({ port: config.port, hostname: process.env.HOST ?? "0.0.0.0" });
console.log(`qEvent admission service listening on ${config.port}`);

const payos = deps.payments.PAYOS;
if (payos?.confirmWebhook && config.payos?.webhookUrl) {
  payos.confirmWebhook(config.payos.webhookUrl).catch((error) => {
    console.error(
      "PayOS webhook confirmation failed",
      error instanceof Error ? error.message : error
    );
  });
}
