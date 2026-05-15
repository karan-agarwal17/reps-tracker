"use client";

import { createContext, useContext, useState, useCallback, useRef, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { springSnappy } from "@/lib/motion";

type PillState = "idle" | "toast" | "success" | "streak";

interface PillContent {
  state: PillState;
  label: string;
  icon?: string;
}

interface StatusPillContextValue {
  showPill: (label: string, state?: PillState, duration?: number) => void;
}

const StatusPillContext = createContext<StatusPillContextValue | null>(null);

export function useStatusPill() {
  const ctx = useContext(StatusPillContext);
  if (!ctx) throw new Error("useStatusPill must be used within StatusPillProvider");
  return ctx;
}

export function StatusPillProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<PillContent | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const showPill = useCallback(
    (label: string, state: PillState = "toast", duration = 2500) => {
      if (timerRef.current) clearTimeout(timerRef.current);

      const icon =
        state === "success" ? "checkmark" :
        state === "streak" ? "flame" :
        undefined;

      setContent({ state, label, icon });
      timerRef.current = setTimeout(() => setContent(null), duration);
    },
    []
  );

  return (
    <StatusPillContext.Provider value={{ showPill }}>
      {children}
      <AnimatePresence>
        {content && (
          <motion.div
            layout
            className="fixed top-[calc(env(safe-area-inset-top)+8px)] left-1/2 z-[70] pointer-events-none"
            initial={{ opacity: 0, y: -20, x: "-50%", scale: 0.8 }}
            animate={{ opacity: 1, y: 0, x: "-50%", scale: 1 }}
            exit={{ opacity: 0, y: -12, x: "-50%", scale: 0.9 }}
            transition={springSnappy}
          >
            <motion.div
              layout
              className="glass noise relative flex items-center gap-2 rounded-full px-4 py-2 shadow-lg shadow-black/10"
              transition={springSnappy}
            >
              {content.icon === "checkmark" && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-green-500">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={3}
                    stroke="white"
                    className="h-3 w-3"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                  </svg>
                </span>
              )}
              {content.icon === "flame" && (
                <span className="text-base">🔥</span>
              )}
              <span className="text-sm font-semibold text-foreground whitespace-nowrap">
                {content.label}
              </span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </StatusPillContext.Provider>
  );
}
