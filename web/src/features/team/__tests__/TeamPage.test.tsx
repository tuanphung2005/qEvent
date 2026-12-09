import { writeToken } from "@/lib/api/token";
import { createQueryClient } from "@/lib/query/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import type { ComponentType, ReactNode } from "react";
import { MemoryRouter } from "react-router";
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

class ResizeObserverStub {
  observe() {
    return undefined;
  }
  unobserve() {
    return undefined;
  }
  disconnect() {
    return undefined;
  }
}

if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;
}

let TeamPage: ComponentType;
let AuthProvider: ComponentType<{ children: ReactNode }>;

beforeAll(async () => {
  globalThis.Request = RelativeRequest as typeof Request;
  ({ AuthProvider } = await import("@/features/auth/auth-context"));
  ({ TeamPage } = await import("../pages/TeamPage"));
});

afterAll(() => {
  globalThis.Request = NativeRequest;
});

beforeEach(() => {
  writeToken("test-token");
});

function renderTeam() {
  return render(
    <QueryClientProvider client={createQueryClient()}>
      <AuthProvider>
        <MemoryRouter>
          <TeamPage />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe("TeamPage deletion", () => {
  it("cảnh báo sự kiện đang phân công trước khi xoá tài khoản", async () => {
    renderTeam();
    await screen.findByText("Tạo tài khoản mới");

    const deleteButtons = await screen.findAllByRole("button", { name: "Xoá" });
    await userEvent.setup().click(deleteButtons[0]);

    expect(await screen.findByText("Đang được phân công vào 1 sự kiện")).toBeInTheDocument();
    expect(screen.getByText(/Tech Summit Vietnam 2026/)).toBeInTheDocument();
  });

  it("xoá tài khoản sau khi xác nhận", async () => {
    let deletedId: string | null = null;
    server.use(
      http.delete("/api/users/:userId", ({ params }) => {
        deletedId = String(params.userId);
        return new HttpResponse(null, { status: 204 });
      }),
    );
    renderTeam();
    await screen.findByText("Tạo tài khoản mới");

    const user = userEvent.setup();
    const deleteButtons = await screen.findAllByRole("button", { name: "Xoá" });
    await user.click(deleteButtons[0]);
    await user.click(await screen.findByRole("button", { name: "Xoá tài khoản" }));

    await waitFor(() => expect(deletedId).not.toBeNull());
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
  });
});
