/**
 * Sentry helpers for error tracking
 *
 * To set up Sentry:
 * 1. Run: npx @sentry/wizard@latest -i nextjs
 * 2. Follow the prompts to create a Sentry project
 * 3. Add SENTRY_DSN to your .env.local
 *
 * This file provides helper functions that work whether or not
 * Sentry is configured.
 */

// Type for Sentry-like client
interface SentryClient {
  captureException: (error: Error, context?: { extra?: Record<string, unknown> }) => void;
  captureMessage: (message: string, level?: string) => void;
  setUser: (user: { id: string; email?: string } | null) => void;
}

// Placeholder implementation when Sentry is not configured
const noOpSentry: SentryClient = {
  captureException: () => {},
  captureMessage: () => {},
  setUser: () => {},
};

// Get the Sentry client (returns no-op if not configured)
function getSentry(): SentryClient {
  // In a real setup, you would import Sentry here:
  // try {
  //   const Sentry = require("@sentry/nextjs");
  //   return Sentry;
  // } catch {
  //   return noOpSentry;
  // }
  return noOpSentry;
}

/**
 * Capture an exception in Sentry
 */
export function captureException(
  error: Error,
  context?: Record<string, unknown>
) {
  const sentry = getSentry();
  sentry.captureException(error, context ? { extra: context } : undefined);

  // Also log to console in development
  if (process.env.NODE_ENV !== "production") {
    console.error("Captured exception:", error, context);
  }
}

/**
 * Capture a message in Sentry
 */
export function captureMessage(message: string, level: "info" | "warning" | "error" = "info") {
  const sentry = getSentry();
  sentry.captureMessage(message, level);

  // Also log to console in development
  if (process.env.NODE_ENV !== "production") {
    console.log(`Captured message [${level}]:`, message);
  }
}

/**
 * Set the current user for Sentry context
 */
export function setUser(user: { id: string; email?: string } | null) {
  const sentry = getSentry();
  sentry.setUser(user);
}

/**
 * Clear the current user context
 */
export function clearUser() {
  setUser(null);
}
