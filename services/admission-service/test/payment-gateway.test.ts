import crypto from "node:crypto";
import { afterEach, describe, expect, it } from "bun:test";
import {
  MomoGateway,
  PayosGateway,
  type MomoConfig,
  type PayosConfig,
} from "../src/services/payment-gateway";

const payosConfig: PayosConfig = {
  clientId: "payos-client",
  apiKey: "payos-api-key",
  checksumKey: "payos-checksum-key",
  apiUrl: "https://api-merchant.payos.vn",
  returnUrl: "https://app.test/payment/return",
  cancelUrl: "https://app.test/payment/return",
  webhookUrl: "https://api.test/api/payments/payos/webhook",
};

const momoConfig: MomoConfig = {
  partnerCode: "MOMOTEST",
  accessKey: "momo-access",
  secretKey: "momo-secret",
  apiUrl: "https://test-payment.momo.vn/v2/gateway/api",
  returnUrl: "https://app.test/payment/return",
  ipnUrl: "https://api.test/api/payments/momo/ipn",
};

function sha256(secret: string, data: string): string {
  return crypto.createHmac("sha256", secret).update(data).digest("hex");
}

/** PayOS signs the sorted keys, values unencoded, null/undefined as ''. */
function payosSign(data: Record<string, unknown>, secret: string): string {
  const raw = Object.keys(data)
    .sort()
    .map((key) => `${key}=${data[key] === null || data[key] === undefined ? "" : String(data[key])}`)
    .join("&");
  return sha256(secret, raw);
}

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("PayOS gateway", () => {
  it("creates a payment link with the documented signature and headers", async () => {
    const gateway = new PayosGateway(payosConfig);
    let capturedBody: Record<string, unknown> = {};
    let capturedHeaders: Record<string, string> = {};

    globalThis.fetch = (async (_url: string, init: RequestInit) => {
      capturedBody = JSON.parse(String(init.body)) as Record<string, unknown>;
      capturedHeaders = init.headers as Record<string, string>;
      return new Response(
        JSON.stringify({
          code: "00",
          desc: "success",
          data: {
            checkoutUrl: "https://pay.payos.vn/web/link-1",
            paymentLinkId: "link-1",
          },
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    }) as typeof fetch;

    const checkout = await gateway.createCheckout({
      transactionId: "1700000000000123",
      provider: "PAYOS",
      amount: 500_000,
      description: "ignored",
      expiresAt: new Date(Date.now() + 900_000),
      clientIp: "203.0.113.5",
    });

    expect(checkout.checkoutUrl).toBe("https://pay.payos.vn/web/link-1");
    expect(checkout.providerRequestId).toBe("link-1");
    expect(capturedHeaders["x-client-id"]).toBe(payosConfig.clientId);
    expect(capturedHeaders["x-api-key"]).toBe(payosConfig.apiKey);
    expect(capturedBody.orderCode).toBe(1700000000000123);
    expect(capturedBody.amount).toBe(500_000);
    expect(String(capturedBody.description)).toHaveLength(9);
    const expected = sha256(
      payosConfig.checksumKey,
      [
        "amount=500000",
        `cancelUrl=${payosConfig.cancelUrl}`,
        `description=${capturedBody.description as string}`,
        "orderCode=1700000000000123",
        `returnUrl=${payosConfig.returnUrl}`,
      ].join("&")
    );
    expect(capturedBody.signature).toBe(expected);
  });

  it("verifies a webhook signature and rejects tampered data", () => {
    const gateway = new PayosGateway(payosConfig);
    const data = {
      orderCode: 1700000000000123,
      amount: 500000,
      description: "QE0000123",
      accountNumber: "12345678",
      reference: "TF230204212323",
      transactionDateTime: "2026-12-14 10:00:00",
      currency: "VND",
      paymentLinkId: "link-1",
      code: "00",
      desc: "Success",
      counterAccountBankId: "",
      counterAccountBankName: "",
      counterAccountName: "",
      counterAccountNumber: "",
      virtualAccountName: "",
      virtualAccountNumber: "",
    };
    const signature = payosSign(data, payosConfig.checksumKey);
    const body = { code: "00", desc: "success", success: true, data, signature };

    const ipn = gateway.parseIpn({ body });
    expect(ipn?.status).toBe("SUCCESS");
    expect(ipn?.transactionId).toBe("1700000000000123");
    expect(ipn?.providerTxnId).toBe("TF230204212323");
    expect(ipn?.providerRequestId).toBe("link-1");

    expect(gateway.parseIpn({ body: { ...body, data: { ...data, amount: 1 } } })).toBeNull();
    expect(gateway.parseIpn({ body: { ...body, signature: "bad" } })).toBeNull();
  });

  it("queries a link and cancels an unpaid link", async () => {
    const gateway = new PayosGateway(payosConfig);
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      const paid = String(url).includes("/cancel") === false;
      return new Response(
        JSON.stringify(
          paid
            ? {
                code: "00",
                data: {
                  status: "PAID",
                  amountPaid: 500000,
                  transactions: [{ reference: "ref-1" }],
                },
              }
            : { code: "00", data: { status: "CANCELLED" } }
        ),
        { status: init.method === "POST" ? 200 : 200, headers: { "content-type": "application/json" } }
      );
    }) as typeof fetch;

    const queried = await gateway.query({ transactionId: "1700000000000123" });
    expect(queried.status).toBe("PAID");
    expect(queried.providerTxnId).toBe("ref-1");

    const cancelled = await gateway.cancel({
      transactionId: "1700000000000123",
      reason: "USER_CANCELLED",
    });
    expect(cancelled.ok).toBe(true);
  });

  it("models refunds as manual bank transfers", async () => {
    const gateway = new PayosGateway(payosConfig);
    expect(gateway.refundMode).toBe("manual");
    const result = await gateway.refund();
    expect(result.ok).toBe(false);
    expect(result.pending).toBe(true);
  });
});

describe("MoMo gateway", () => {
  it("signs the create request and returns the pay URL", async () => {
    const gateway = new MomoGateway(momoConfig);
    let captured: Record<string, unknown> = {};

    globalThis.fetch = (async (_url: string, init: RequestInit) => {
      captured = JSON.parse(String(init.body)) as Record<string, unknown>;
      return new Response(JSON.stringify({ resultCode: 0, payUrl: "https://momo.test/pay" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }) as typeof fetch;

    const checkout = await gateway.createCheckout({
      transactionId: "txn-1",
      provider: "MOMO",
      amount: 500_000,
      description: "Thanh toan don hang txn-1",
      expiresAt: new Date(Date.now() + 900_000),
      clientIp: "127.0.0.1",
    });

    expect(checkout.checkoutUrl).toBe("https://momo.test/pay");
    expect(checkout.providerRequestId).toBe(captured.requestId as string);
    const signed = [
      `accessKey=${momoConfig.accessKey}`,
      `amount=500000`,
      `extraData=`,
      `ipnUrl=${momoConfig.ipnUrl}`,
      `orderId=txn-1`,
      `orderInfo=${captured.orderInfo as string}`,
      `partnerCode=${momoConfig.partnerCode}`,
      `redirectUrl=${momoConfig.returnUrl}`,
      `requestId=${captured.requestId as string}`,
      `requestType=captureWallet`,
    ].join("&");
    expect(captured.signature).toBe(sha256(momoConfig.secretKey, signed));
  });

  it("accepts a correctly signed IPN and rejects a tampered result code", () => {
    const gateway = new MomoGateway(momoConfig);
    const fields = {
      amount: "500000",
      extraData: "",
      message: "Successful.",
      orderId: "txn-1",
      orderInfo: "Thanh toan don hang txn-1",
      orderType: "momo_wallet",
      partnerCode: momoConfig.partnerCode,
      payType: "qr",
      requestId: "req-1",
      responseTime: "1710000000000",
      resultCode: "0",
      transId: "2400000001",
    };
    const signature = sha256(
      momoConfig.secretKey,
      [
        `accessKey=${momoConfig.accessKey}`,
        `amount=${fields.amount}`,
        `extraData=${fields.extraData}`,
        `message=${fields.message}`,
        `orderId=${fields.orderId}`,
        `orderInfo=${fields.orderInfo}`,
        `orderType=${fields.orderType}`,
        `partnerCode=${fields.partnerCode}`,
        `payType=${fields.payType}`,
        `requestId=${fields.requestId}`,
        `responseTime=${fields.responseTime}`,
        `resultCode=${fields.resultCode}`,
        `transId=${fields.transId}`,
      ].join("&")
    );
    const body = { ...fields, signature };

    const ipn = gateway.parseIpn({ body });
    expect(ipn?.status).toBe("SUCCESS");
    expect(ipn?.providerTxnId).toBe("2400000001");
    expect(ipn?.providerRequestId).toBe("req-1");

    expect(gateway.parseIpn({ body: { ...body, resultCode: "99" } })).toBeNull();
    expect(gateway.parseIpn({ body: { ...body, partnerCode: "OTHER" } })).toBeNull();
  });
});
