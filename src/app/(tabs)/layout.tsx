"use client";

import { usePathname } from "next/navigation";
import TabBar from "@/components/TabBar";
import ConditionalHeader from "@/components/ConditionalHeader";
import AuthGuard from "@/components/AuthGuard";
import { OfflineProvider } from "@/components/OfflineProvider";
import { ErrorBoundary } from "@/components/ErrorBoundary";

// Pages where the full Header is shown (it handles its own safe-area top padding)
const HEADER_PAGES = ["/focus", "/log", "/progress", "/progress/goals", "/stats"];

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
              <div className="mx-auto max-w-lg px-4 py-6">{children}</div>
            </main>
            <TabBar />
          </div>
        </ErrorBoundary>
      </OfflineProvider>
    </AuthGuard>
  );
}
