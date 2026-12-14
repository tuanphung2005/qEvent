import { createQueryClient } from "@/lib/query/client";
import { redirectTo } from "@/lib/redirect";
import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import type { ComponentType } from "react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { eventFixture } from "../../../../test/msw/fixtures";
import { server } from "../../../../test/msw/server";

vi.mock("@/lib/redirect", () => ({ redirectTo: vi.fn() }));
vi.mock("@/features/auth/auth-context", () => ({
  useAuth: () => ({
    user: {
      id: "0f7a1b2c-0000-4000-8000-000000000003",
      email: "attendee@qevent.com",
      fullName: "Nguyễn Văn An",
      role: "ATTENDEE",
    },
  }),
}));

const NativeRequest = globalThis.Request;
const origin = window.location.origin;

class RelativeRequest extends NativeRequest {
  constructor(input: RequestInfo | URL, init?: RequestInit) {
    super(
      typeof input === "string" && input.startsWith("/") ? new URL(input, origin) : input,
      init,
    );
  }
}

let CheckoutPage: ComponentType;

beforeAll(async () => {
  globalThis.Request = RelativeRequest as typeof Request;
  ({ CheckoutPage } = await import("../pages/CheckoutPage"));
});

afterAll(() => {
  globalThis.Request = NativeRequest;
});

beforeEach(() => {
  vi.mocked(redirectTo).mockReset();
  server.use(
    http.get("/api/payments/providers", () => HttpResponse.json({ providers: ["PAYOS", "MOMO"] })),
  );
});

function renderCheckout() {
  return render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={[`/my/events/${eventFixture.id}`]}>
        <Routes>
          <Route path="/my/events/:eventId" element={<CheckoutPage />} />
          <Route path="/my/orders/:orderId" element={<div>order-detail</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("CheckoutPage", () => {
  it("posts one idempotent order and opens the free-order detail", async () => {
    let body: {
      eventId: string;
      ticketTypeId: string;
      quantity: number;
      paymentMethod: string;
      attendees?: Array<{ name: string; email?: string }>;
    } | null = null;
    let idempotencyKey: string | null = null;
    server.use(
      http.post("/api/orders", async ({ request }) => {
        idempotencyKey = request.headers.get("idempotency-key");
        body = (await request.json()) as {
          eventId: string;
          ticketTypeId: string;
          quantity: number;
          paymentMethod: string;
          attendees?: Array<{ name: string; email?: string }>;
        };
        return HttpResponse.json({
          order: { id: "order-free-1", status: "CONFIRMED", tickets: [] },
        });
      }),
    );

    renderCheckout();

    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: /Standard/ }));
    await user.click(screen.getByRole("button", { name: "Tăng số lượng" }));
    await user.click(screen.getByRole("button", { name: /MoMo/ }));
    await user.click(screen.getByRole("button", { name: /Đặt vé & thanh toán/ }));

    expect(await screen.findByText("order-detail")).toBeInTheDocument();
    expect(idempotencyKey).toBeTruthy();
    expect(body).toEqual({
      eventId: eventFixture.id,
      ticketTypeId: "tt-1",
      quantity: 2,
      paymentMethod: "MOMO",
      attendees: [{ name: "Nguyễn Văn An" }, { name: "Nguyễn Văn An" }],
    });
  });

  it("redirects a priced order to the provider checkout", async () => {
    server.use(
      http.post("/api/orders", () =>
        HttpResponse.json({
          order: { id: "order-paid-1", status: "PENDING_PAYMENT", tickets: [] },
          payment: {
            transactionId: "txn-1",
            provider: "PAYOS",
            amount: 500000,
            status: "PENDING",
            checkoutUrl: "https://pay.payos.vn/web/txn-1",
            expiresAt: "2026-11-09T08:15:00.000Z",
          },
        }),
      ),
    );

    renderCheckout();

    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: /Standard/ }));
    await user.click(screen.getByRole("button", { name: /Đặt vé & thanh toán/ }));

    await vi.waitFor(() =>
      expect(redirectTo).toHaveBeenCalledWith("https://pay.payos.vn/web/txn-1"),
    );
  });

  it("reuses the idempotency key after a lost response", async () => {
    const keys: string[] = [];
    let attempts = 0;
    server.use(
      http.post("/api/orders", ({ request }) => {
        keys.push(request.headers.get("idempotency-key") ?? "");
        attempts += 1;
        if (attempts === 1) {
          return HttpResponse.json(
            { code: "SERVICE_UNAVAILABLE", message: "down" },
            { status: 503 },
          );
        }
        return HttpResponse.json({
          order: { id: "order-free-2", status: "CONFIRMED", tickets: [] },
        });
      }),
    );

    renderCheckout();
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: /Standard/ }));
    await user.click(screen.getByRole("button", { name: /Đặt vé & thanh toán/ }));
    expect(await screen.findByText("Chưa đặt được vé")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Đặt vé & thanh toán/ }));

    expect(await screen.findByText("order-detail")).toBeInTheDocument();
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBeTruthy();
    expect(keys[0]).toBe(keys[1]);
  });
});
