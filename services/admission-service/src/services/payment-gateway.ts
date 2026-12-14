import crypto from "node:crypto";
import { InfraError, resilientFetch } from "../lib/resilient-fetch";
import type { ServiceResult } from "../lib/result";

export type PaymentProvider = "PAYOS" | "MOMO";

export const PAYMENT_PROVIDERS: PaymentProvider[] = ["PAYOS", "MOMO"];

export function isPaymentProvider(value: unknown): value is PaymentProvider {
  return typeof value === "string" && PAYMENT_PROVIDERS.includes(value as PaymentProvider);
}

export type NormalizedIpn = {
  /** Our PaymentTransaction id. For PayOS this is the numeric orderCode. */
  transactionId: string;
  provider: PaymentProvider;
  status: "SUCCESS" | "FAILED" | "PENDING";
  /** Amount in VND. */
  amount: number;
  /** Provider transaction/reference number, used for audit and refunds. */
  providerTxnId: string;
  providerRequestId?: string;
  resultCode: string;
  raw: unknown;
};

export type CheckoutInput = {
  transactionId: string;
  provider: PaymentProvider;
  amount: number;
  description: string;
  expiresAt: Date;
  clientIp: string;
};

export type RefundInput = {
  transactionId: string;
  providerTxnId: string;
  providerCreateDate: string;
  transactionAmount: number;
  amount: number;
  description: string;
  requestId: string;
};

export type RefundResult = {
  ok: boolean;
  providerRefundId?: string;
  pending?: boolean;
  reason?: string;
};

export type QueryResult = {
  status: "PAID" | "FAILED" | "PENDING" | "NOT_FOUND";
  providerTxnId?: string;
  amount?: number;
  raw?: unknown;
};

export type CheckoutResult = {
  checkoutUrl: string;
  providerRequestId?: string;
  providerCreateDate?: string;
};

export type CancelResult = { ok: boolean; reason?: string };

export interface PaymentGateway {
  readonly provider: PaymentProvider;
  /**
   * PayOS is bank transfer: the merchant refunds manually and the organizer
   * confirms it. MoMo exposes a provider refund API.
   */
  readonly refundMode: "provider" | "manual";
  createCheckout(input: CheckoutInput): Promise<CheckoutResult>;
  /** Verifies the provider signature. Returns null for an invalid callback. */
  parseIpn(input: { query?: Record<string, unknown>; body?: unknown }): NormalizedIpn | null;
  /** The exact HTTP response the provider expects for an IPN. */
  ipnResponse(result: ServiceResult): { status: number; body: unknown };
  refund(input: RefundInput): Promise<RefundResult>;
  query(input: { transactionId: string; providerCreateDate?: string }): Promise<QueryResult>;
  /** Cancels an unpaid provider payment link, when the provider supports it. */
  cancel?(input: { transactionId: string; reason: string }): Promise<CancelResult>;
  /** Registers the public webhook URL with the provider. */
  confirmWebhook?(webhookUrl: string): Promise<void>;
}

export type PaymentGateways = Partial<Record<PaymentProvider, PaymentGateway>>;

export type PayosConfig = {
  clientId: string;
  apiKey: string;
  checksumKey: string;
  /** Base URL, e.g. https://api-merchant.payos.vn */
  apiUrl: string;
  returnUrl: string;
  cancelUrl: string;
  webhookUrl?: string;
};

export type MomoConfig = {
  partnerCode: string;
  accessKey: string;
  secretKey: string;
  /** Base URL ending in /v2/gateway/api. */
  apiUrl: string;
  returnUrl: string;
  ipnUrl: string;
};

function hmac(algorithm: "sha256" | "sha512", secret: string, data: string): string {
  return crypto.createHmac(algorithm, secret).update(data).digest("hex");
}

function safeEqual(expected: string, actual: string): boolean {
  const left = Buffer.from(expected, "utf8");
  const right = Buffer.from(actual, "utf8");
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function asString(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return undefined;
}

function newRequestId(): string {
  return crypto.randomBytes(16).toString("hex");
}

function payosSignData(data: Record<string, unknown>): string {
  return Object.keys(data)
    .sort()
    .map((key) => {
      const value = data[key];
      const text =
        value === null || value === undefined || value === "undefined" || value === "null"
          ? ""
          : String(value);
      return `${key}=${text}`;
    })
    .join("&");
}

/** payOS: VietQR / bank-transfer payments with a signed webhook. */
export class PayosGateway implements PaymentGateway {
  readonly provider = "PAYOS" as const;
  readonly refundMode = "manual" as const;

  constructor(private readonly config: PayosConfig) {}

  private headers(): Record<string, string> {
    return {
      "content-type": "application/json",
      "x-client-id": this.config.clientId,
      "x-api-key": this.config.apiKey,
    };
  }

  private endpoint(path: string): string {
    return `${this.config.apiUrl.replace(/\/+$/, "")}${path}`;
  }

  async createCheckout(input: CheckoutInput): Promise<CheckoutResult> {
    const orderCode = Number(input.transactionId);
    if (!Number.isSafeInteger(orderCode) || orderCode <= 0) {
      throw new Error("PAYOS_INVALID_ORDER_CODE");
    }
    const amount = Math.round(input.amount);
    // Non-linked bank accounts limit the transfer memo to 9 characters.
    const description = `QE${String(orderCode).slice(-7)}`;
    const signature = hmac(
      "sha256",
      this.config.checksumKey,
      [
        `amount=${amount}`,
        `cancelUrl=${this.config.cancelUrl}`,
        `description=${description}`,
        `orderCode=${orderCode}`,
        `returnUrl=${this.config.returnUrl}`,
      ].join("&")
    );

    const response = await resilientFetch(
      this.endpoint("/v2/payment-requests"),
      {
        method: "POST",
        headers: this.headers(),
        body: JSON.stringify({
          orderCode,
          amount,
          description,
          cancelUrl: this.config.cancelUrl,
          returnUrl: this.config.returnUrl,
          signature,
          expiredAt: Math.floor(input.expiresAt.getTime() / 1000),
        }),
      },
      { timeoutMs: 15_000, retries: 0 }
    );
    const payload = asRecord(response.body);
    const code = asString(payload.code);
    if (code !== "00") {
      throw new Error(
        `PAYOS_CREATE_${code ?? response.status}: ${asString(payload.desc) ?? "create failed"}`
      );
    }
    const data = asRecord(payload.data);
    const checkoutUrl = asString(data.checkoutUrl);
    if (!checkoutUrl) throw new Error("PAYOS_CREATE_NO_CHECKOUT_URL");
    return {
      checkoutUrl,
      providerRequestId: asString(data.paymentLinkId),
    };
  }

  parseIpn(input: { query?: Record<string, unknown>; body?: unknown }): NormalizedIpn | null {
    const source = asRecord(input.body ?? input.query);
    const data = asRecord(source.data);
    const signature = asString(source.signature);
    if (!signature || Object.keys(data).length === 0) return null;

    const expected = hmac("sha256", this.config.checksumKey, payosSignData(data));
    if (!safeEqual(expected, signature)) return null;

    const orderCode = asString(data.orderCode);
    const amount = Number(asString(data.amount) ?? Number.NaN);
    if (!orderCode || !Number.isFinite(amount)) return null;

    const resultCode = asString(data.code) ?? "?";
    return {
      transactionId: orderCode,
      provider: "PAYOS",
      status: resultCode === "00" ? "SUCCESS" : "FAILED",
      amount,
      providerTxnId:
        asString(data.reference) ?? asString(data.paymentLinkId) ?? asString(orderCode) ?? "",
      providerRequestId: asString(data.paymentLinkId),
      resultCode,
      raw: source,
    };
  }

  ipnResponse(_result: ServiceResult): { status: number; body: unknown } {
    // PayOS only requires a 2xx to stop retrying. The body is informational.
    return { status: 200, body: { success: true } };
  }

  async refund(): Promise<RefundResult> {
    // payOS pays into a bank account; refunds are manual bank transfers.
    return { ok: false, pending: true, reason: "MANUAL_REFUND_REQUIRED" };
  }

  async query(input: {
    transactionId: string;
    providerCreateDate?: string;
  }): Promise<QueryResult> {
    const response = await resilientFetch(
      this.endpoint(`/v2/payment-requests/${encodeURIComponent(input.transactionId)}`),
      { headers: this.headers() },
      { timeoutMs: 15_000, retries: 0 }
    );
    const payload = asRecord(response.body);
    if (asString(payload.code) !== "00") {
      return { status: "NOT_FOUND", raw: payload };
    }
    const data = asRecord(payload.data ?? payload);
    const status = asString(data.status);
    const transactions = Array.isArray(data.transactions) ? data.transactions : [];
    const first = asRecord(transactions[0]);
    const amount = Number(asString(data.amountPaid) ?? asString(data.amount) ?? 0);
    if (status === "PAID") {
      return {
        status: "PAID",
        providerTxnId: asString(first.reference) ?? asString(data.paymentLinkId),
        amount,
        raw: payload,
      };
    }
    if (status === "PENDING" || status === "PROCESSING" || status === "UNDERPAID") {
      // UNDERPAID has money but not enough: keep it for a human, do not cancel.
      return { status: "PENDING", raw: payload };
    }
    if (status === "CANCELLED" || status === "EXPIRED" || status === "FAILED") {
      return { status: "FAILED", raw: payload };
    }
    return { status: "FAILED", raw: payload };
  }

  async cancel(input: { transactionId: string; reason: string }): Promise<CancelResult> {
    try {
      const response = await resilientFetch(
        this.endpoint(`/v2/payment-requests/${encodeURIComponent(input.transactionId)}/cancel`),
        {
          method: "POST",
          headers: this.headers(),
          body: JSON.stringify({ cancellationReason: input.reason }),
        },
        { timeoutMs: 15_000, retries: 0 }
      );
      const payload = asRecord(response.body);
      const code = asString(payload.code);
      const data = asRecord(payload.data ?? payload);
      if (code === "00" && asString(data.status) === "CANCELLED") return { ok: true };
      return {
        ok: false,
        reason: asString(payload.desc) ?? `PAYOS_CANCEL_${code ?? response.status}`,
      };
    } catch (error) {
      return { ok: false, reason: error instanceof Error ? error.message : "PAYOS_CANCEL_FAILED" };
    }
  }

  async confirmWebhook(webhookUrl: string): Promise<void> {
    const response = await resilientFetch(
      this.endpoint("/confirm-webhook"),
      {
        method: "POST",
        headers: this.headers(),
        body: JSON.stringify({ webhookUrl }),
      },
      { timeoutMs: 15_000, retries: 0 }
    );
    const payload = asRecord(response.body);
    if (asString(payload.code) !== "00") {
      throw new Error(
        `PAYOS_CONFIRM_WEBHOOK_${asString(payload.code) ?? response.status}: ${
          asString(payload.desc) ?? "failed"
        }`
      );
    }
  }
}

export class MomoGateway implements PaymentGateway {
  readonly provider = "MOMO" as const;
  readonly refundMode = "provider" as const;

  constructor(private readonly config: MomoConfig) {}

  private endpoint(path: string): string {
    return `${this.config.apiUrl.replace(/\/+$/, "")}${path}`;
  }

  async createCheckout(input: CheckoutInput): Promise<CheckoutResult> {
    const requestId = newRequestId();
    const orderInfo = `Thanh toan don hang ${input.transactionId}`;
    const extraData = "";
    const amount = String(Math.round(input.amount));
    const requestType = "captureWallet";
    const signature = hmac(
      "sha256",
      this.config.secretKey,
      [
        `accessKey=${this.config.accessKey}`,
        `amount=${amount}`,
        `extraData=${extraData}`,
        `ipnUrl=${this.config.ipnUrl}`,
        `orderId=${input.transactionId}`,
        `orderInfo=${orderInfo}`,
        `partnerCode=${this.config.partnerCode}`,
        `redirectUrl=${this.config.returnUrl}`,
        `requestId=${requestId}`,
        `requestType=${requestType}`,
      ].join("&")
    );

    const response = await resilientFetch(
      this.endpoint("/create"),
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          partnerCode: this.config.partnerCode,
          partnerName: "qEvent",
          storeId: "qEvent",
          requestId,
          amount,
          orderId: input.transactionId,
          orderInfo,
          redirectUrl: this.config.returnUrl,
          ipnUrl: this.config.ipnUrl,
          lang: "vi",
          requestType,
          autoCapture: true,
          extraData,
          signature,
        }),
      },
      { timeoutMs: 15_000, retries: 0 }
    );
    const payload = asRecord(response.body);
    const resultCode = asString(payload.resultCode);
    if (resultCode !== "0") {
      throw new Error(
        `MOMO_CREATE_${resultCode ?? response.status}: ${asString(payload.message) ?? "create failed"}`
      );
    }
    const payUrl = asString(payload.payUrl);
    if (!payUrl) throw new Error("MOMO_CREATE_NO_PAY_URL");
    return { checkoutUrl: payUrl, providerRequestId: requestId };
  }

  parseIpn(input: { query?: Record<string, unknown>; body?: unknown }): NormalizedIpn | null {
    const source = asRecord(input.body ?? input.query);
    const signature = asString(source.signature);
    if (!signature) return null;
    if (asString(source.partnerCode) !== this.config.partnerCode) return null;

    const orderId = asString(source.orderId);
    const requestId = asString(source.requestId);
    const amount = Number(asString(source.amount) ?? Number.NaN);
    const transId = asString(source.transId);
    const resultCode = asString(source.resultCode);
    if (!orderId || !requestId || !transId || resultCode === undefined || !Number.isFinite(amount)) {
      return null;
    }

    const signedFields: Array<[string, string]> = [
      ["accessKey", this.config.accessKey],
      ["amount", asString(source.amount) ?? ""],
      ["extraData", asString(source.extraData) ?? ""],
      ["message", asString(source.message) ?? ""],
      ["orderId", orderId],
      ["orderInfo", asString(source.orderInfo) ?? ""],
      ["orderType", asString(source.orderType) ?? ""],
      ["partnerCode", this.config.partnerCode],
      ["payType", asString(source.payType) ?? ""],
      ["requestId", requestId],
      ["responseTime", asString(source.responseTime) ?? ""],
      ["resultCode", resultCode],
      ["transId", transId],
    ];
    const expected = hmac(
      "sha256",
      this.config.secretKey,
      signedFields.map(([key, value]) => `${key}=${value}`).join("&")
    );
    if (!safeEqual(expected, signature)) return null;

    const code = Number(resultCode);
    const status =
      code === 0
        ? "SUCCESS"
        : code === 1000 || code === 7000 || code === 7002
          ? "PENDING"
          : "FAILED";

    return {
      transactionId: orderId,
      provider: "MOMO",
      status,
      amount,
      providerTxnId: transId,
      providerRequestId: requestId,
      resultCode,
      raw: source,
    };
  }

  ipnResponse(result: ServiceResult): { status: number; body: unknown } {
    if (result.status >= 200 && result.status < 300) return { status: 204, body: null };
    return { status: result.status, body: result.body };
  }

  async refund(input: RefundInput): Promise<RefundResult> {
    const refundOrderId = newRequestId();
    const description = `Hoan tien don hang ${input.transactionId}`;
    const amount = String(Math.round(input.amount));
    const signature = hmac(
      "sha256",
      this.config.secretKey,
      [
        `accessKey=${this.config.accessKey}`,
        `amount=${amount}`,
        `description=${description}`,
        `orderId=${refundOrderId}`,
        `partnerCode=${this.config.partnerCode}`,
        `requestId=${input.requestId}`,
        `transId=${input.providerTxnId}`,
      ].join("&")
    );
    const response = await resilientFetch(
      this.endpoint("/refund"),
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          partnerCode: this.config.partnerCode,
          orderId: refundOrderId,
          requestId: input.requestId,
          amount,
          transId: input.providerTxnId,
          lang: "vi",
          description,
          signature,
        }),
      },
      { timeoutMs: 15_000, retries: 0 }
    );
    const payload = asRecord(response.body);
    const resultCode = asString(payload.resultCode);
    if (resultCode === "1000" || resultCode === "7000" || resultCode === "7002") {
      return { ok: false, pending: true, reason: "REFUND_PROCESSING" };
    }
    if (resultCode !== "0") {
      return {
        ok: false,
        reason: `MOMO_REFUND_${resultCode ?? response.status}: ${
          asString(payload.message) ?? "refund failed"
        }`,
      };
    }
    return {
      ok: true,
      providerRefundId: asString(payload.transId) ?? refundOrderId,
    };
  }

  async query(input: {
    transactionId: string;
    providerCreateDate?: string;
  }): Promise<QueryResult> {
    const requestId = newRequestId();
    const signature = hmac(
      "sha256",
      this.config.secretKey,
      [
        `accessKey=${this.config.accessKey}`,
        `orderId=${input.transactionId}`,
        `partnerCode=${this.config.partnerCode}`,
        `requestId=${requestId}`,
      ].join("&")
    );
    const response = await resilientFetch(
      this.endpoint("/query"),
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          partnerCode: this.config.partnerCode,
          requestId,
          orderId: input.transactionId,
          lang: "vi",
          signature,
        }),
      },
      { timeoutMs: 15_000, retries: 0 }
    );
    const payload = asRecord(response.body);
    const resultCode = Number(asString(payload.resultCode));
    if (resultCode === 0) {
      return {
        status: "PAID",
        providerTxnId: asString(payload.transId),
        amount: Number(asString(payload.amount) ?? 0),
        raw: payload,
      };
    }
    if (resultCode === 1000 || resultCode === 7000 || resultCode === 7002) {
      return { status: "PENDING", raw: payload };
    }
    if (resultCode === 1001) return { status: "NOT_FOUND", raw: payload };
    return { status: "FAILED", raw: payload };
  }
}
