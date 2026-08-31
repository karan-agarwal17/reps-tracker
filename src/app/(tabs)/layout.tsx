"use client";

import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import TabBar from "@/components/layout/TabBar";
import ConditionalHeader from "@/components/providers/ConditionalHeader";
import AuthGuard from "@/components/providers/AuthGuard";
import { OfflineProvider } from "@/components/providers/OfflineProvider";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { pageSlide } from "@/lib/motion";

// Pages where the full Header is shown (it handles its own safe-area top padding)
const HEADER_PAGES = ["/focus", "/log", "/progress", "/progress/goals", "/stats", "/settings"];

export default function TabsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const hasHeader = HEADER_PAGES.includes(pathname);

  return (
    <AuthGuard>
      <OfflineProvider>
        <ErrorBoundary>
          <div className="flex min-h-screen flex-col">
            <ConditionalHeader />
            <main className={`flex-1 pb-[calc(5rem+env(safe-area-inset-bottom))] ${!hasHeader ? "pt-[env(safe-area-inset-top)]" : ""}`}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={pathname}
                  variants={pageSlide}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="mx-auto max-w-lg px-4 py-6"
                >
                  {children}
                </motion.div>
              </AnimatePresence>
            </main>
            <TabBar />
          </div>
        </ErrorBoundary>
      </OfflineProvider>
    </AuthGuard>
  );
}
