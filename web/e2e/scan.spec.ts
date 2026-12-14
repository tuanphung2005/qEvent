import { expect, test } from "@playwright/test";
import { scanA11y, seedBase, signInWithToken } from "./fixtures";

const API_BASE = process.env.E2E_API_BASE ?? "http://localhost:8000";

async function api<T>(path: string, token: string): Promise<T | null> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!response.ok) return null;
  return (await response.json()) as T;
}

type OrderBody = {
  order: { id: string; status: string; tickets: Array<{ id: string }> };
};

type EventDetail = {
  event: { ticketTypes: Array<{ id: string; price: number }> };
};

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

/**
 * Buys one fresh 0đ ticket through the real saga. The paid path now requires a
 * real provider redirect, which e2e cannot complete, so the scan spec uses the
 * free ticket type the seed provides.
 */
async function createScannableTicket(
  attendeeToken: string,
  staffToken: string,
  eventId: string,
): Promise<string | null> {
  const detail = await api<EventDetail>(`/api/events/${eventId}`, staffToken);
  const ticketTypeId = detail?.event.ticketTypes.find((type) => type.price === 0)?.id;
  if (!ticketTypeId) return null;

  const created = await post<OrderBody>(
    "/api/orders",
    attendeeToken,
    { eventId, ticketTypeId, quantity: 1, paymentMethod: "PAYOS" },
    { "idempotency-key": `e2e-scan-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}` },
  );
  let order: OrderBody["order"] | undefined = created.data?.order;
  if (created.status === 202 && order) {
    const orderId = order.id;
    for (let attempt = 0; attempt < 20 && order.status === "PENDING"; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 500));
      const current: OrderBody | null = await api<OrderBody>(
        `/api/orders/${orderId}`,
        attendeeToken,
      );
      if (current?.order) order = current.order;
    }
  }

  return order?.status === "CONFIRMED" ? (order.tickets[0]?.id ?? null) : null;
}

test.describe("quét vé", () => {
  test("mã rác: khối đỏ kèm lý do", async ({ page }) => {
    const { staffToken } = await seedBase();
    await signInWithToken(page, staffToken);
    await page.goto("/scan");
    await expect(page.getByRole("heading", { name: "Quét vé" })).toBeVisible();

    await page.getByLabel("Dán nội dung mã QR").fill("khong-phai-ma-qr");
    await page.getByRole("button", { name: "Soát vé" }).click();

    const result = page.getByRole("status");
    await expect(result).toContainText("Mã QR không hợp lệ");
    await expect(result).toContainText("hết hạn");
  });

  test("vé PAID: xanh, rồi vàng khi quét lại cùng vé", async ({ page }) => {
    const { staffToken, attendeeToken } = await seedBase();
    const events = await api<{ events: Array<{ id: string; startTime: string }> }>(
      "/api/events",
      staffToken,
    );
    if (!events?.events.length) {
      throw new Error("Chưa có sự kiện trong DB seed — chạy `bun run seed`.");
    }
    let eventId: string | null = null;
    for (const event of events.events.filter((item) => Date.parse(item.startTime) > Date.now())) {
      const detail = await api<EventDetail>(`/api/events/${event.id}`, staffToken);
      if (detail?.event.ticketTypes.some((type) => type.price === 0)) {
        eventId = event.id;
        break;
      }
    }
    if (!eventId) {
      throw new Error("Seed cần một hạng vé 0đ để e2e quét vé không cần cổng thanh toán.");
    }
    await signInWithToken(page, staffToken);
    await page.goto("/scan");
    await expect(page.getByRole("heading", { name: "Quét vé" })).toBeVisible();

    const results = await scanA11y(page);
    const serious = results.violations.filter(
      (violation) => violation.impact === "serious" || violation.impact === "critical",
    );
    expect(serious).toEqual([]);

    const ticketId = await createScannableTicket(attendeeToken, staffToken, eventId);
    if (!ticketId) {
      throw new Error("Không tạo được vé miễn phí qua API — kiểm tra hạng vé 0đ.");
    }

    // Fetch the 30s token right before scanning so the second scan stays inside its window.
    const qr = await api<{ qrToken: string }>(`/api/tickets/${ticketId}/qr-token`, staffToken);
    expect(qr?.qrToken).toBeTruthy();

    const input = page.getByLabel("Dán nội dung mã QR");
    await input.fill(qr?.qrToken ?? "");
    await page.getByRole("button", { name: "Soát vé" }).click();
    await expect(page.getByRole("status")).toContainText("Vé hợp lệ");
    await page.getByRole("button", { name: "Quét tiếp" }).click();

    // The scanner ignores the same code for 3s; waiting it out must yield 409 → amber.
    await page.waitForTimeout(3200);
    await input.fill(qr?.qrToken ?? "");
    await page.getByRole("button", { name: "Soát vé" }).click();
    await expect(page.getByRole("status")).toContainText("Vé đã được soát");
  });
});
