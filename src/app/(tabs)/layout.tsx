"use client";

import TabBar from "@/components/TabBar";
import ConditionalHeader from "@/components/ConditionalHeader";
import AuthGuard from "@/components/AuthGuard";
import { OfflineProvider } from "@/components/OfflineProvider";
import { ErrorBoundary } from "@/components/ErrorBoundary";

export default function TabsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>
      <OfflineProvider>
        <ErrorBoundary>
          <div className="flex min-h-screen flex-col">
            <ConditionalHeader />
            <main className="flex-1 pb-[calc(5rem+env(safe-area-inset-bottom))]">
              <div className="mx-auto max-w-lg px-4 py-6">{children}</div>
            </main>
            <TabBar />
          </div>
        </ErrorBoundary>
      </OfflineProvider>
    </AuthGuard>
  );
}
