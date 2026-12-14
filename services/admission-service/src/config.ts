import path from "node:path";
import type { MomoConfig, PayosConfig } from "./services/payment-gateway";

const serviceRoot = path.resolve(import.meta.dir, "..");

function requiredInProduction(name: string): string | undefined {
  if (process.env.NODE_ENV === "production" && !process.env[name]) {
    throw new Error(`${name} is required in production`);
  }
  return process.env[name];
}

const isProduction = process.env.NODE_ENV === "production";

function buildPayosConfig(): PayosConfig | undefined {
  const values = {
    clientId: process.env.PAYOS_CLIENT_ID,
    apiKey: process.env.PAYOS_API_KEY,
    checksumKey: process.env.PAYOS_CHECKSUM_KEY,
    apiUrl: process.env.PAYOS_API_URL,
    returnUrl: process.env.PAYOS_RETURN_URL,
    cancelUrl: process.env.PAYOS_CANCEL_URL,
    webhookUrl: process.env.PAYOS_WEBHOOK_URL,
  };
  const missing = Object.entries(values)
    .filter(([, value]) => !value)
    .map(([key]) => key);
  if (missing.length === 0) {
    return {
      clientId: values.clientId!,
      apiKey: values.apiKey!,
      checksumKey: values.checksumKey!,
      apiUrl: values.apiUrl!,
      returnUrl: values.returnUrl!,
      cancelUrl: values.cancelUrl!,
      webhookUrl: values.webhookUrl!,
    };
  }
  if (missing.length < Object.keys(values).length) {
    throw new Error(`PayOS config is incomplete: ${missing.join(", ")}`);
  }
  return undefined;
}

function buildMomoConfig(): MomoConfig | undefined {
  const values = {
    partnerCode: process.env.MOMO_PARTNER_CODE,
    accessKey: process.env.MOMO_ACCESS_KEY,
    secretKey: process.env.MOMO_SECRET_KEY,
    apiUrl: process.env.MOMO_API_URL,
    returnUrl: process.env.MOMO_RETURN_URL,
    ipnUrl: process.env.MOMO_IPN_URL,
  };
  const missing = Object.entries(values)
    .filter(([, value]) => !value)
    .map(([key]) => key);
  if (missing.length === 0) {
    return {
      partnerCode: values.partnerCode!,
      accessKey: values.accessKey!,
      secretKey: values.secretKey!,
      apiUrl: values.apiUrl!,
      returnUrl: values.returnUrl!,
      ipnUrl: values.ipnUrl!,
    };
  }
  if (missing.length < Object.keys(values).length) {
    throw new Error(`MoMo config is incomplete: ${missing.join(", ")}`);
  }
  return undefined;
}

const payos = buildPayosConfig();
const momo = buildMomoConfig();

if (isProduction && !payos && !momo) {
  throw new Error("At least one payment provider (PAYOS or MOMO) must be configured");
}

export const config = {
  port: Number(process.env.PORT) || 3002,
  jwtSecret: requiredInProduction("JWT_SECRET") ?? "qevent_dev_jwt_secret_change_me",
  internalToken:
    requiredInProduction("INTERNAL_SERVICE_TOKEN") ?? "qevent_internal_service_token_dev",
  eventServiceUrl: process.env.EVENT_SERVICE_URL ?? "http://localhost:3001",
  keysDir: path.resolve(serviceRoot, process.env.KEYS_DIR ?? "keys"),
  // Must stay below the gateway's 2000ms timeout; see deps.ts.
  requestTimeoutMs: Number(process.env.INTERNAL_TIMEOUT_MS) || 1000,
  reconcileIntervalMs: Number(process.env.RECONCILE_INTERVAL_MS) || 5000,
  reconcileLeaseMs: Number(process.env.RECONCILE_LEASE_MS) || 30_000,
  paymentTtlMs: Number(process.env.PAYMENT_TTL_MS) || 15 * 60_000,
  payos,
  momo,
  serviceRoot,
};
