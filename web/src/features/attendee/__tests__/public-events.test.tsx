import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { eventFixture } from "../../../../test/msw/fixtures";
import { PublicEventsPage } from "../pages/PublicEventsPage";

const refetch = vi.fn();

vi.mock("../api", () => ({
  usePublicEvents: () => ({
    data: [eventFixture],
    isLoading: false,
    isError: false,
    refetch,
  }),
}));

function LoginProbe() {
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;
  return <div>login-from:{from}</div>;
}

describe("PublicEventsPage", () => {
  beforeEach(() => {
    refetch.mockReset();
  });

  it("renders the catalogue without a session and returns buyers to checkout after login", async () => {
    render(
      <MemoryRouter initialEntries={["/discover"]}>
        <Routes>
          <Route path="/discover" element={<PublicEventsPage />} />
          <Route path="/login" element={<LoginProbe />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText(eventFixture.name)).toBeInTheDocument();
    expect(screen.getByText(eventFixture.venue)).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByRole("link", { name: /Đăng nhập để mua/ }));

    expect(await screen.findByText(`login-from:/my/events/${eventFixture.id}`)).toBeInTheDocument();
  });
});
