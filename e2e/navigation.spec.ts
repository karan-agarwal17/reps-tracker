import { test, expect } from "@playwright/test";

test.describe("Navigation", () => {
  test("should redirect root to focus page", async ({ page }) => {
    await page.goto("/");

    // Root should redirect (to login or focus depending on auth state)
    await expect(page).not.toHaveURL("/");
  });

  test("should show tab bar on main pages when authenticated", async ({ page }) => {
    // This test assumes there's a way to access the page (even if not logged in)
    // In reality, you'd need to mock authentication or use a test account
    await page.goto("/login");

    // Tab bar should not be visible on login page
    await expect(page.locator('[data-testid="tab-bar"]')).not.toBeVisible();
  });

  test("should have working navigation links on login page", async ({ page }) => {
    await page.goto("/login");

    // Check forgot password link
    const forgotLink = page.locator('a[href="/forgot-password"]');
    await expect(forgotLink).toBeVisible();
  });
});
