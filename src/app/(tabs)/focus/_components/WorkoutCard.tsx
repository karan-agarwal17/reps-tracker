"use client";

import { type ReactNode } from "react";
import { motion } from "framer-motion";
import { staggerItem } from "@/lib/motion";

interface WorkoutCardProps {
  label: string;
  /** SVG icon element or emoji string rendered inside the icon box */
  icon: ReactNode;
  /** Tailwind color token used for the pending state, e.g. "purple", "emerald", "sky" */
  accentColor: "purple" | "emerald" | "sky";
  isCompleted: boolean;
  isFutureDate: boolean;
  tapVerb: string;
  onTap: () => void;
}

const accentStyles = {
  purple: {
    bg: "bg-gradient-to-br from-purple-500/12 to-violet-500/8 dark:from-purple-500/20 dark:to-violet-500/10",
    iconBg: "bg-purple-500/15 dark:bg-purple-500/20",
    subtitle: "text-purple-500 dark:text-purple-400",
  },
  emerald: {
    bg: "bg-gradient-to-br from-emerald-500/12 to-teal-500/8 dark:from-emerald-500/20 dark:to-teal-500/10",
    iconBg: "bg-emerald-500/15 dark:bg-emerald-500/20",
    subtitle: "text-emerald-500 dark:text-emerald-400",
  },
  sky: {
    bg: "bg-gradient-to-br from-sky-500/12 to-blue-500/8 dark:from-sky-500/20 dark:to-blue-500/10",
    iconBg: "bg-sky-500/15 dark:bg-sky-500/20",
    subtitle: "text-sky-500 dark:text-sky-400",
  },
};

const completedBg =
  "bg-gradient-to-br from-green-500/15 to-emerald-500/10 dark:from-green-500/20 dark:to-emerald-500/10";
const completedIconBg = "bg-green-500/15 dark:bg-green-500/20";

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
  const accent = accentStyles[accentColor];

  return (
    <motion.button
      variants={staggerItem}
      whileTap={{ scale: 0.97 }}
      onClick={() => (isFutureDate ? undefined : onTap())}
      className={`relative w-full overflow-hidden rounded-2xl p-5 text-left transition-all ${
        done ? completedBg : accent.bg
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-11 w-11 items-center justify-center rounded-xl text-lg ${
              done ? completedIconBg : accent.iconBg
            }`}
          >
            {icon}
          </div>
          <div>
            <p
              className={`text-base font-semibold ${
                done ? "text-green-700 dark:text-green-300" : "text-foreground"
              }`}
            >
              {label}
            </p>
            <p
              className={`text-sm ${
                isFutureDate
                  ? accent.subtitle
                  : done
                  ? "text-green-600/70 dark:text-green-400/70"
                  : "text-muted-foreground"
              }`}
            >
              {isFutureDate ? "Scheduled" : done ? "Completed" : `Tap to log ${tapVerb}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {done && (
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-green-500">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={3}
                stroke="currentColor"
                className="h-3.5 w-3.5 text-white"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
              </svg>
            </div>
          )}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className="h-5 w-5 text-muted-foreground/50"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
          </svg>
        </div>
      </div>
    </motion.button>
  );
}
