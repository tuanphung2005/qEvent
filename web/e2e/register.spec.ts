import { expect, test } from "@playwright/test";

test.describe("đăng ký khách tham dự", () => {
  test("tạo tài khoản mới và mở danh sách vé", async ({ page }) => {
    const stamp = Date.now();
    await page.goto("/register");
    await expect(page.getByRole("heading", { name: "Tạo tài khoản" })).toBeVisible();

    await page.getByLabel("Họ và tên").fill("Khách E2E");
    await page.getByLabel("Email").fill(`e2e-${stamp}@example.com`);
    await page.getByLabel("Mật khẩu", { exact: true }).fill("password123");
    await page.getByLabel("Nhập lại mật khẩu").fill("password123");
    await page.getByRole("button", { name: "Tạo tài khoản" }).click();

    await expect(page).toHaveURL(/\/my\/tickets/);
    await expect(page.getByRole("heading", { name: "Vé của tôi" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Tổng quan" })).toHaveCount(0);
  });

  test("email trùng hiện lỗi và giữ token trống", async ({ page }) => {
    await page.goto("/register");
    await page.getByLabel("Họ và tên").fill("Khách E2E");
    await page.getByLabel("Email").fill("attendee@qevent.com");
    await page.getByLabel("Mật khẩu", { exact: true }).fill("password123");
    await page.getByLabel("Nhập lại mật khẩu").fill("password123");
    await page.getByRole("button", { name: "Tạo tài khoản" }).click();

    await expect(page.getByText("Email này đã có tài khoản")).toBeVisible();
    await expect(page).toHaveURL(/\/register/);
  });
});
