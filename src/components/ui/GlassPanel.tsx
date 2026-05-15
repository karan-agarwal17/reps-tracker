"use client";

import { type ReactNode } from "react";

interface GlassPanelProps {
  children: ReactNode;
  className?: string;
  highlight?: boolean;
  noise?: boolean;
  as?: "div" | "button";
  onClick?: () => void;
}

export function GlassPanel({
  children,
  className = "",
  highlight = true,
  noise = true,
  as: Tag = "div",
  onClick,
}: GlassPanelProps) {
  return (
    <Tag
      onClick={onClick}
      className={`relative overflow-hidden glass ${highlight ? "glass-highlight" : ""} ${noise ? "noise" : ""} ${className}`}
    >
      {children}
    </Tag>
  );
}
