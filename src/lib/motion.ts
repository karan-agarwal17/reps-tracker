import type { Variants, Transition } from "framer-motion";

// ── Spring presets ──

export const springBouncy: Transition = {
  type: "spring",
  stiffness: 400,
  damping: 25,
};

export const springGentle: Transition = {
  type: "spring",
  stiffness: 300,
  damping: 30,
};

export const springSnappy: Transition = {
  type: "spring",
  stiffness: 500,
  damping: 32,
};

export const springOvershoot: Transition = {
  type: "spring",
  stiffness: 380,
  damping: 18,
};

// ── Card press ──

export const cardPress = {
  whileTap: { scale: 0.97 },
  transition: springBouncy,
};

// ── Stagger container/item for lists ──

export const staggerContainer: Variants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.05,
    },
  },
};

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: {
    opacity: 1,
    y: 0,
    transition: springGentle,
  },
};

// ── Page enter ──

export const pageEnter: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      type: "spring",
      stiffness: 260,
      damping: 30,
      delay: 0.05,
    },
  },
};

// ── Page slide (route transitions) ──

export const pageSlide: Variants = {
  initial: { opacity: 0, x: 8 },
  animate: {
    opacity: 1,
    x: 0,
    transition: springSnappy,
  },
  exit: {
    opacity: 0,
    x: -8,
    transition: { duration: 0.15 },
  },
};

// ── Modal spring ──

export const modalSpring = {
  initial: { y: "100%" },
  animate: { y: 0 },
  exit: { y: "100%" },
  transition: {
    type: "spring" as const,
    damping: 25,
    stiffness: 300,
  },
};

// ── Rubber band for drag-to-dismiss ──

export function rubberBand(value: number, threshold: number): number {
  if (value < 0) return value;
  const ratio = 1 - value / (value + threshold);
  return value * ratio;
}
