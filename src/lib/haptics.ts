/** Haptic feedback utilities using navigator.vibrate */

function vibrate(pattern: number | number[]) {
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
