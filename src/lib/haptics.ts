/**
 * Haptic feedback utilities using navigator.vibrate.
 *
 * Note: navigator.vibrate() is a no-op on iOS Safari — it doesn't exist.
 * This is intentional: the API serves as an extension point for future
 * Capacitor/native wrapping where real haptic feedback can be provided.
 */

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function vibrate(pattern: number | number[]) {
  if (prefersReducedMotion()) return;
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    navigator.vibrate(pattern);
  }
}

/** Light tap - quick-rep buttons, small interactions */
export function hapticLight() {
  vibrate(10);
}

/** Medium impact - swipe threshold crossed */
export function hapticMedium() {
  vibrate(20);
}

/** Heavy impact - all goals complete */
export function hapticHeavy() {
  vibrate([30, 50, 30]);
}

/** Success pattern - goal completion */
export function hapticSuccess() {
  vibrate([10, 30, 20]);
}
