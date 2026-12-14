import crypto from "node:crypto";
import { expect, test } from "@playwright/test";
import { seedBase, signInWithToken } from "./fixtures";

const API_BASE = process.env.E2E_API_BASE ?? "http://localhost:8000";

async function api<T>(path: string, token: string): Promise<T | null> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!response.ok) return null;
  return (await response.json()) as T;
}

async function post<T>(
  path: string,
  token: string,
  body: unknown,
  headers: Record<string, string> = {},
): Promise<{ status: number; data: T | null }> {
  const response = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
      ...headers,
    },
    body: JSON.stringify(body),
  });
  const text = await response.text();
  let data: T | null = null;
  try {
    data = text ? (JSON.parse(text) as T) : null;
  } catch {
    data = null;
  }
  return { status: response.status, data };
}

type OrderBody = {
  order: {
    id: string;
    status: string;
    totalAmount: number;
    tickets: Array<{ id: string; status: string }>;
  };
  payment?: {
    transactionId: string;
    provider: string;
    amount: number;
    status: string;
    checkoutUrl: string | null;
  };
};

type StaffOrderBody = {
  order: { id: string; status: string };
  transactions?: Array<{ providerRequestId?: string | null }>;
};

type EventsBody = { events: Array<{ id: string }> };
type EventDetail = { event: { ticketTypes: Array<{ id: string; price: number }> } };

function payosSignature(data: Record<string, unknown>, checksumKey: string): string {
  const raw = Object.keys(data)
    .sort()
    .map(
      (key) => `${key}=${data[key] === null || data[key] === undefined ? "" : String(data[key])}`,
    )
    .join("&");
  return crypto.createHmac("sha256", checksumKey).update(raw).digest("hex");
}

test.describe("mua vé và thanh toán", () => {
  test("khách đặt vé và được chuyển tới PayOS", async ({ page }) => {
    test.skip(
      process.env.E2E_REAL_PAYMENT !== "1",
      "Set E2E_REAL_PAYMENT=1 with PayOS sandbox credentials and a public webhook URL.",
    );
    const { attendeeToken } = await seedBase();
    await signInWithToken(page, attendeeToken);

    await page.goto("/my/events");
    await expect(page.getByRole("heading", { name: "Sự kiện" })).toBeVisible();
    await page
      .getByRole("link", { name: /Mua vé/ })
      .first()
      .click();
    await expect(page.getByText("Chọn hạng vé")).toBeVisible();
    await page
      .getByRole("button", { name: /Còn \d+ vé/ })
      .first()
      .click();

    const payos = page.getByRole("button", { name: /Chuyển khoản QR/ });
    await expect(payos).toBeVisible();
    await payos.click();
    await page.getByRole("button", { name: "Đặt vé & thanh toán" }).click();

    await expect(page).toHaveURL(/pay\.payos\.vn/, { timeout: 30_000 });
  });

  test("webhook PayOS đã ký xác nhận đơn và trang return mở đúng đơn", async ({ page }) => {
    test.skip(
      process.env.E2E_REAL_PAYMENT !== "1" || !process.env.PAYOS_CHECKSUM_KEY,
      "Set E2E_REAL_PAYMENT=1 and PAYOS_CHECKSUM_KEY (source .env) to run the signed webhook test.",
    );
    const checksumKey = process.env.PAYOS_CHECKSUM_KEY as string;
    const { attendeeToken, organizerToken } = await seedBase();

    const events = await api<EventsBody>("/api/events", organizerToken);
    if (!events?.events.length) {
      throw new Error("Chưa có sự kiện trong DB seed — chạy `bun run seed`.");
    }
    let picked: { eventId: string; ticketTypeId: string } | null = null;
    for (const event of events.events) {
      const detail = await api<EventDetail>(`/api/events/${event.id}`, organizerToken);
      const type = detail?.event.ticketTypes.find((item) => item.price > 0);
      if (type) {
        picked = { eventId: event.id, ticketTypeId: type.id };
        break;
      }
    }
    if (!picked) throw new Error("Cần một sự kiện có hạng vé trả phí cho e2e PayOS.");

    const created = await post<OrderBody>(
      "/api/orders",
      attendeeToken,
      {
        eventId: picked.eventId,
        ticketTypeId: picked.ticketTypeId,
        quantity: 1,
        paymentMethod: "PAYOS",
      },
      { "idempotency-key": `e2e-payos-${Date.now()}` },
    );
    expect(created.status).toBe(201);
    const order = created.data?.order;
    const payment = created.data?.payment;
    if (!order || !payment?.transactionId) {
      throw new Error(`Không tạo được đơn PayOS: ${JSON.stringify(created.data)}`);
    }

    const staffOrder = await api<StaffOrderBody>(`/api/orders/${order.id}`, organizerToken);
    const paymentLinkId = staffOrder?.transactions?.[0]?.providerRequestId;
    if (!paymentLinkId) {
      throw new Error("Không đọc được PayOS paymentLinkId của giao dịch.");
    }

    const data: Record<string, unknown> = {
      orderCode: Number(payment.transactionId),
      amount: payment.amount,
      description: `QE${payment.transactionId.slice(-7)}`,
      accountNumber: "12345678",
      reference: `E2E-${Date.now()}`,
      transactionDateTime: "2026-12-14 10:00:00",
      currency: "VND",
      paymentLinkId,
      code: "00",
      desc: "Success",
      counterAccountBankId: "",
      counterAccountBankName: "",
      counterAccountName: "",
      counterAccountNumber: "",
      virtualAccountName: "",
      virtualAccountNumber: "",
    };
    const webhook = await fetch(`${API_BASE}/api/payments/payos/webhook`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        code: "00",
        desc: "success",
        success: true,
        data,
        signature: payosSignature(data, checksumKey),
      }),
    });
    expect(webhook.status).toBe(200);

    const confirmed = await api<OrderBody>(`/api/orders/${order.id}`, attendeeToken);
    expect(confirmed?.order.status).toBe("CONFIRMED");
    expect(confirmed?.order.tickets.every((ticket) => ticket.status === "PAID")).toBe(true);

    await signInWithToken(page, attendeeToken);
    await page.goto(`/payment/return?orderCode=${payment.transactionId}`);
    await expect(page).toHaveURL(new RegExp(`/my/orders/${order.id}`), { timeout: 30_000 });
    await expect(page.getByText("Đã xác nhận")).toBeVisible();
  });

  test("khách xem được trạng thái thanh toán khi quay lại", async ({ page }) => {
    const { attendeeToken } = await seedBase();
    await signInWithToken(page, attendeeToken);

    await page.goto("/my/orders");
    await expect(page.getByRole("heading", { name: "Đơn hàng" })).toBeVisible();
  });
});
