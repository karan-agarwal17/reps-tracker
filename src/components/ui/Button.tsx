"use client";

import { type ReactNode } from "react";
import { motion } from "framer-motion";
import { springBouncy } from "@/lib/motion";
import { hapticLight } from "@/lib/haptics";

type ButtonVariant = "primary" | "glass" | "ghost" | "destructive";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps {
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
  className?: string;
  "aria-label"?: string;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-gradient-to-r from-brand-warm via-brand-hot to-brand-cool text-white shadow-lg shadow-brand-hot/20",
  glass:
    "glass glass-highlight text-foreground",
  ghost:
    "bg-transparent text-foreground hover:bg-surface-2",
  destructive:
    "bg-red-500/15 text-red-500 dark:bg-red-500/20 dark:text-red-400",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-sm rounded-[var(--r-sm)]",
  md: "h-11 px-5 text-sm rounded-[var(--r-md)]",
  lg: "h-13 px-6 text-base rounded-[var(--r-lg)]",
};

export function Button({
  children,
  variant = "primary",
  size = "md",
  onClick,
  disabled = false,
  type = "button",
  className = "",
  ...rest
}: ButtonProps) {
  return (
    <motion.button
      type={type}
      disabled={disabled}
      whileTap={{ scale: 0.96 }}
      transition={springBouncy}
      onClick={() => {
        if (disabled) return;
        hapticLight();
        onClick?.();
      }}
      className={`inline-flex items-center justify-center font-semibold transition-all disabled:opacity-40 disabled:pointer-events-none ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      {...rest}
    >
      {children}
    </motion.button>
  );
}
