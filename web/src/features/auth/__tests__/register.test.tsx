import { createQueryClient } from "@/lib/query/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import type { ComponentType, ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { server } from "../../../../test/msw/server";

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

let RegisterPage: ComponentType;
let AuthProvider: ComponentType<{ children: ReactNode }>;
let clearToken: typeof import("@/lib/api/token").clearToken;
let readToken: typeof import("@/lib/api/token").readToken;

beforeAll(async () => {
  globalThis.Request = RelativeRequest as typeof Request;
  ({ AuthProvider } = await import("@/features/auth/auth-context"));
  ({ RegisterPage } = await import("../pages/RegisterPage"));
  ({ clearToken, readToken } = await import("@/lib/api/token"));
});

afterAll(() => {
  globalThis.Request = NativeRequest;
});

beforeEach(() => {
  clearToken();
});

function renderRegister(from = "/my/tickets") {
  return render(
    <QueryClientProvider client={createQueryClient()}>
      <AuthProvider>
        <MemoryRouter initialEntries={[{ pathname: "/register", state: { from } }]}>
          <Routes>
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/my/tickets" element={<div>danh sách vé</div>} />
            <Route path="/my/tickets/:ticketId" element={<div>chi tiết vé</div>} />
            <Route path="/join/:code" element={<div>lời mời</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

async function fillForm(email = "new@example.com") {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Họ và tên"), "Nguyễn Văn An");
  await user.type(screen.getByLabelText("Email"), email);
  await user.type(screen.getByLabelText("Mật khẩu"), "password123");
  await user.type(screen.getByLabelText("Nhập lại mật khẩu"), "password123");
  await user.click(screen.getByRole("button", { name: "Tạo tài khoản" }));
  return user;
}

describe("RegisterPage", () => {
  it("tạo tài khoản, lưu token và mở danh sách vé", async () => {
    server.use(
      http.post("/api/auth/register", () =>
        HttpResponse.json({
          token: "new-token",
          user: {
            id: "user-1",
            email: "new@example.com",
            fullName: "Nguyễn Văn An",
            role: "ATTENDEE",
          },
        }),
      ),
      http.get("/api/auth/me", () =>
        HttpResponse.json({
          user: {
            id: "user-1",
            email: "new@example.com",
            fullName: "Nguyễn Văn An",
            role: "ATTENDEE",
          },
        }),
      ),
    );

    renderRegister();
    await fillForm();

    expect(await screen.findByText("danh sách vé")).toBeInTheDocument();
    expect(readToken()).toBe("new-token");
  });

  it("giữ returnTo an toàn cho lời mời", async () => {
    server.use(
      http.post("/api/auth/register", () =>
        HttpResponse.json({
          token: "invite-token",
          user: {
            id: "user-2",
            email: "invite@example.com",
            fullName: "Khách Mời",
            role: "ATTENDEE",
          },
        }),
      ),
      http.get("/api/auth/me", () =>
        HttpResponse.json({
          user: {
            id: "user-2",
            email: "invite@example.com",
            fullName: "Khách Mời",
            role: "ATTENDEE",
          },
        }),
      ),
    );

    renderRegister("/join/invite-code-123");
    await fillForm("invite@example.com");

    expect(await screen.findByText("lời mời")).toBeInTheDocument();
  });

  it("hiện lỗi EMAIL_TAKEN và không lưu token", async () => {
    server.use(
      http.post("/api/auth/register", () =>
        HttpResponse.json(
          { code: "EMAIL_TAKEN", message: "Email is already registered" },
          { status: 409 },
        ),
      ),
    );

    renderRegister();
    await fillForm("taken@example.com");

    expect(
      await screen.findByText("Email này đã có tài khoản. Đăng nhập hoặc dùng email khác."),
    ).toBeInTheDocument();
    expect(readToken()).toBeNull();
  });
});
