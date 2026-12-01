import { createQueryClient } from "@/lib/query/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ComponentType, ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { attendeeUser } from "../../../test/msw/fixtures";
import { server } from "../../../test/msw/server";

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

let RequireAttendee: ComponentType<{ children: ReactNode }>;
let AuthProvider: ComponentType<{ children: ReactNode }>;
let writeToken: typeof import("@/lib/api/token").writeToken;
let clearToken: typeof import("@/lib/api/token").clearToken;

beforeAll(async () => {
  globalThis.Request = RelativeRequest as typeof Request;
  ({ RequireAttendee } = await import("../RequireRole"));
  ({ AuthProvider } = await import("../../features/auth/auth-context"));
  ({ writeToken, clearToken } = await import("@/lib/api/token"));
});

afterAll(() => {
  globalThis.Request = NativeRequest;
});

afterEach(() => clearToken());

function renderGuard() {
  return render(
    <QueryClientProvider client={createQueryClient()}>
      <AuthProvider>
        <MemoryRouter initialEntries={["/my/tickets"]}>
          <Routes>
            <Route
              path="/my/tickets"
              element={
                <RequireAttendee>
                  <div>vé của tôi</div>
                </RequireAttendee>
              }
            />
            <Route path="/dashboard" element={<div>bảng điều khiển</div>} />
            <Route path="/login" element={<div>đăng nhập</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe("RequireAttendee", () => {
  it("cho khách tham dự vào shell vé", async () => {
    writeToken("attendee-token");
    server.use(http.get("/api/auth/me", () => HttpResponse.json({ user: attendeeUser })));
    renderGuard();
    expect(await screen.findByText("vé của tôi")).toBeInTheDocument();
  });

  it("đẩy nhân sự về console", async () => {
    writeToken("staff-token");
    server.use(
      http.get("/api/auth/me", () =>
        HttpResponse.json({
          user: {
            id: "organizer-1",
            email: "organizer@qevent.com",
            fullName: "Ban tổ chức",
            role: "ORGANIZER",
          },
        }),
      ),
    );
    renderGuard();
    expect(await screen.findByText("bảng điều khiển")).toBeInTheDocument();
  });

  it("đẩy khách chưa đăng nhập về login", async () => {
    renderGuard();
    expect(await screen.findByText("đăng nhập")).toBeInTheDocument();
  });
});
