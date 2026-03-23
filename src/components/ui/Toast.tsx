"use client";

import { createContext, useContext, useState, useCallback, useRef, type ReactNode } from "react";

type ToastType = "success" | "error" | "undo" | "pr";

interface ToastOptions {
  duration?: number;
  onUndo?: () => void;
  onRetry?: () => void;
}

interface ToastState {
  message: string;
  type: ToastType;
  options: ToastOptions;
  id: number;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType, options?: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const [visible, setVisible] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const idRef = useRef(0);

  const dismiss = useCallback(() => {
    setVisible(false);
    setTimeout(() => setToast(null), 200);
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = "success", options: ToastOptions = {}) => {
      if (timerRef.current) clearTimeout(timerRef.current);

      const id = ++idRef.current;
      setToast({ message, type, options, id });

      // Trigger enter animation on next frame
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setVisible(true));
      });

      const duration = options.duration ?? (type === "undo" ? 5000 : 3000);
      timerRef.current = setTimeout(dismiss, duration);
    },
    [dismiss]
  );

  const handleUndo = useCallback(() => {
    if (toast?.options.onUndo) {
      toast.options.onUndo();
    }
    if (timerRef.current) clearTimeout(timerRef.current);
    dismiss();
  }, [toast, dismiss]);

  const handleRetry = useCallback(() => {
    if (toast?.options.onRetry) {
      toast.options.onRetry();
    }
    if (timerRef.current) clearTimeout(timerRef.current);
    dismiss();
  }, [toast, dismiss]);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast && (
        <div className="fixed left-0 right-0 z-[60] flex justify-center px-4 pointer-events-none" style={{ bottom: "calc(5rem + env(safe-area-inset-bottom) + 0.75rem)" }}>
          <div
            className={`pointer-events-auto flex items-center gap-3 rounded-xl px-4 py-3 shadow-lg transition-all duration-200 ${
              visible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
            } ${
              toast.type === "error"
                ? "bg-red-600 text-white"
                : toast.type === "pr"
                ? "bg-gradient-to-r from-amber-500 to-yellow-500 text-white shadow-amber-500/30"
                : "bg-gray-800 text-white dark:bg-gray-200 dark:text-gray-900"
            }`}
          >
            {toast.type === "pr" && <span className="text-lg">🏆</span>}
            <span className="text-sm font-medium">{toast.message}</span>
            {toast.type === "undo" && toast.options.onUndo && (
              <button
                type="button"
                onClick={handleUndo}
                className="ml-1 rounded-lg px-3 py-1 text-sm font-bold text-amber-400 hover:bg-white/10 dark:text-amber-600 dark:hover:bg-black/10 transition-colors"
              >
                Undo
              </button>
            )}
            {toast.type === "error" && toast.options.onRetry && (
              <button
                type="button"
                onClick={handleRetry}
                className="ml-1 rounded-lg px-3 py-1 text-sm font-bold text-red-200 hover:bg-white/10 transition-colors"
              >
                Retry
              </button>
            )}
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}
