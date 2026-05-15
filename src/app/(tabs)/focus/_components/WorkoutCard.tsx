"use client";

import { type ReactNode } from "react";
import { motion } from "framer-motion";
import { staggerItem } from "@/lib/motion";
import { GlassPanel } from "@/components/ui/GlassPanel";

interface WorkoutCardProps {
  label: string;
  icon: ReactNode;
  accentColor: "purple" | "emerald" | "sky";
  isCompleted: boolean;
  isFutureDate: boolean;
  tapVerb: string;
  onTap: () => void;
}

const accentDots: Record<string, string> = {
  purple: "bg-purple-500",
  emerald: "bg-emerald-500",
  sky: "bg-sky-500",
};

export default function WorkoutCard({
  label,
  icon,
  accentColor,
  isCompleted,
  isFutureDate,
  tapVerb,
  onTap,
}: WorkoutCardProps) {
  const done = !isFutureDate && isCompleted;

  return (
    <motion.div variants={staggerItem}>
      <GlassPanel
        as="button"
        onClick={() => (isFutureDate ? undefined : onTap())}
        className="w-full rounded-[var(--r-lg)] p-4 text-left"
      >
        <motion.div whileTap={{ scale: 0.97 }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* Accent dot */}
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-[var(--r-sm)] ${
                  done ? "bg-green-500/15 dark:bg-green-500/20" : "bg-[var(--surface-2)]"
                }`}
              >
                {icon}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  {!done && (
                    <div className={`h-2 w-2 rounded-full ${accentDots[accentColor]}`} />
                  )}
                  <p
                    className={`text-base font-semibold ${
                      done ? "text-green-600 dark:text-green-400" : "text-foreground"
                    }`}
                  >
                    {label}
                  </p>
                </div>
                <p
                  className={`text-sm ${
                    done
                      ? "text-green-600/60 dark:text-green-400/60"
                      : "text-muted-foreground"
                  }`}
                >
                  {isFutureDate ? "Scheduled" : done ? "Completed" : `Tap to log ${tapVerb}`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {done && (
                <div
                  className="flex h-6 w-6 items-center justify-center rounded-full specular-sweep"
                  style={{
                    background: "linear-gradient(135deg, var(--brand-warm), var(--brand-hot))",
                  }}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={3}
                    stroke="currentColor"
                    className="h-3 w-3 text-white"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m4.5 12.75 6 6 9-13.5"
                    />
                  </svg>
                </div>
              )}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-4 w-4 text-muted-foreground/40"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m8.25 4.5 7.5 7.5-7.5 7.5"
                />
              </svg>
            </div>
          </div>
        </motion.div>
      </GlassPanel>
    </motion.div>
  );
}
