import { Page } from "@playwright/test";

/**
 * Helper to log in a test user
 */
export async function loginUser(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await page.click('button[type="submit"]');

  // Wait for redirect to focus page
  await page.waitForURL("/focus", { timeout: 10000 });
}

/**
 * Helper to sign out a user
 */
export async function signOutUser(page: Page) {
  await page.click('button:has-text("Sign out")');
  await page.waitForURL("/login", { timeout: 5000 });
}

/**
 * Test user credentials (for e2e testing)
 */
export const TEST_USER = {
  email: process.env.TEST_USER_EMAIL || "test@example.com",
  password: process.env.TEST_USER_PASSWORD || "testpassword123",
};
