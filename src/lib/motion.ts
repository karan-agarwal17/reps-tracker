import type { Variants, Transition } from "framer-motion";

// Spring presets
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

// Card press animation
export const cardPress = {
  whileTap: { scale: 0.97 },
  transition: springBouncy,
};

// Stagger container/item for lists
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

// Page enter animation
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

// Modal spring animation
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
