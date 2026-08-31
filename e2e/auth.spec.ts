import { test, expect } from "@playwright/test";

test.describe("Authentication", () => {
  test("should show login page for unauthenticated users", async ({ page }) => {
    await page.goto("/focus");

    // Should redirect to login
    await expect(page).toHaveURL(/\/login/);
  });

  test("should display login form", async ({ page }) => {
    await page.goto("/login");

    // Check form elements exist
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test("should show error for invalid credentials", async ({ page }) => {
    // Hermetic test: mock Supabase GoTrue so it doesn't depend on a real
    // project / network access. 400 + invalid_grant is what Supabase returns
    // for wrong credentials, and supabase-js surfaces the message as-is.
    await page.route("**/auth/v1/token**", async (route) => {
      await route.fulfill({
        status: 400,
        contentType: "application/json",
        body: JSON.stringify({
          error: "invalid_grant",
          error_description: "Invalid login credentials",
          msg: "Invalid login credentials",
        }),
      });
    });

    await page.goto("/login");

    await page.fill('input[type="email"]', "invalid@example.com");
    await page.fill('input[type="password"]', "wrongpassword");
    await page.click('button[type="submit"]');

    // Should show error message (the exact message depends on your implementation)
    await expect(page.locator("text=Invalid")).toBeVisible({ timeout: 5000 });
  });

  test("should have link to forgot password", async ({ page }) => {
    await page.goto("/login");

    await expect(page.locator('a[href="/forgot-password"]')).toBeVisible();
  });
});
