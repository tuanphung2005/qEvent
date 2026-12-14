import { expect, test } from "@playwright/test";

test.describe("cửa hàng công khai", () => {
  test("khách chưa đăng nhập xem được sự kiện đang mở bán", async ({ page }) => {
    await page.goto("/discover");

    await expect(page.getByRole("heading", { name: "Sự kiện đang mở bán" })).toBeVisible();
    const buyLink = page.getByRole("link", { name: /Đăng nhập để mua/ }).first();
    await expect(buyLink).toBeVisible();
    await buyLink.click();

    await expect(page).toHaveURL(/\/login$/);
  });
});
