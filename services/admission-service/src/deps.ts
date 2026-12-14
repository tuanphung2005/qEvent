import type { PrismaClient } from "@prisma/client";
import { config } from "./config";
import { prisma } from "./lib/prisma";
import { getKeys } from "./lib/keys";
import { HttpEventClient, type EventClient } from "./services/event-client";
import {
  MomoGateway,
  PayosGateway,
  type PaymentGateways,
} from "./services/payment-gateway";

export type Deps = {
  prisma: PrismaClient;
  keys: { privateKey: string; publicKey: string };
  eventClient: EventClient;
  payments: PaymentGateways;
  now: () => Date;
  jwtSecret: string;
  internalToken: string;
  requestTimeoutMs: number;
  reconcileLeaseMs: number;
  paymentTtlMs: number;
};

export function makeDeps(overrides: Partial<Deps> = {}): Deps {
  const internalToken = overrides.internalToken ?? config.internalToken;
  return {
    prisma: overrides.prisma ?? prisma,
    keys: overrides.keys ?? getKeys(),
    eventClient:
      overrides.eventClient ??
      new HttpEventClient(config.eventServiceUrl, internalToken, {
        timeoutMs: config.requestTimeoutMs,
        // Admission answers 202 when Event is slow: no retry here, so the client
        // gets a pending order instead of the gateway timing out.
        retries: 0,
      }),
    payments:
      overrides.payments ??
      {
        ...(config.payos ? { PAYOS: new PayosGateway(config.payos) } : {}),
        ...(config.momo ? { MOMO: new MomoGateway(config.momo) } : {}),
      },
    now: overrides.now ?? (() => new Date()),
    jwtSecret: overrides.jwtSecret ?? config.jwtSecret,
    internalToken,
    requestTimeoutMs: overrides.requestTimeoutMs ?? config.requestTimeoutMs,
    reconcileLeaseMs: overrides.reconcileLeaseMs ?? config.reconcileLeaseMs,
    paymentTtlMs: overrides.paymentTtlMs ?? config.paymentTtlMs,
  };
}
