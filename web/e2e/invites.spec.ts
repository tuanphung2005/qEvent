import { expect, test } from "@playwright/test";

const API_BASE = process.env.E2E_API_BASE ?? "http://localhost:8000";

async function organizerToken(): Promise<string> {
  const response = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "organizer@qevent.com", password: "password123" }),
  });
  if (!response.ok) throw new Error(`Đăng nhập organizer thất bại: HTTP ${response.status}`);
  return ((await response.json()) as { token: string }).token;
}

async function createInvite(token: string): Promise<{ code: string; eventName: string }> {
  const stamp = Date.now();
  const start = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);
  const eventResponse = await fetch(`${API_BASE}/api/events`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify({
      name: `E2E Invite ${stamp}`,
      venue: "E2E Hall",
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      maxCapacity: 20,
      ticketTypes: [{ name: "Khách mời", price: 0, quota: 10 }],
    }),
  });
  if (!eventResponse.ok) throw new Error(`Tạo sự kiện thất bại: HTTP ${eventResponse.status}`);
  const eventBody = (await eventResponse.json()) as {
    event: { id: string; name: string; ticketTypes: Array<{ id: string; price: number }> };
  };
  const freeType = eventBody.event.ticketTypes.find((type) => type.price === 0);
  if (!freeType) throw new Error("Sự kiện e2e không có loại vé miễn phí");

  const inviteResponse = await fetch(`${API_BASE}/api/invites`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify({
      eventId: eventBody.event.id,
      ticketTypeId: freeType.id,
      label: "Khách E2E",
      maxUses: 1,
    }),
  });
  if (!inviteResponse.ok) throw new Error(`Tạo lời mời thất bại: HTTP ${inviteResponse.status}`);
  const inviteBody = (await inviteResponse.json()) as { code: string };
  return { code: inviteBody.code, eventName: eventBody.event.name };
}

test.describe("lời mời và nhận vé", () => {
  test("khách mở link, đăng ký, nhận vé và thấy mã QR", async ({ page }) => {
    const token = await organizerToken();
    const invite = await createInvite(token);
    const stamp = Date.now();

    await page.goto(`/join/${invite.code}`);
    await expect(page.getByText(invite.eventName)).toBeVisible();
    await expect(page.getByText("Khách E2E")).toBeVisible();

    await page.getByRole("link", { name: "Tạo tài khoản và nhận vé" }).click();
    await page.getByLabel("Họ và tên").fill("Khách Nhận Vé");
    await page.getByLabel("Email").fill(`invite-${stamp}@example.com`);
    await page.getByLabel("Mật khẩu", { exact: true }).fill("password123");
    await page.getByLabel("Nhập lại mật khẩu").fill("password123");
    await page.getByRole("button", { name: "Tạo tài khoản" }).click();

    await expect(page).toHaveURL(new RegExp(`/join/${invite.code}`));
    await page.getByRole("button", { name: "Nhận vé miễn phí" }).click();

    await expect(page).toHaveURL(/\/my\/tickets\/.+/);
    await page.getByRole("button", { name: "Hiện mã QR" }).click();
    await expect(page.getByAltText("Mã QR vào cổng")).toBeVisible();
    await expect(page.getByText(/Mã hết hạn sau \d+ giây/)).toBeVisible();
  });
});
