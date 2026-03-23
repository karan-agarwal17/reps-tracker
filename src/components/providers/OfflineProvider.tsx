"use client";

import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";
import {
  isOnline,
  getPendingCount,
  syncPendingOperations,
  setupOfflineSyncListeners,
} from "@/lib/offline/offlineSync";
import { useToast } from "@/components/ui/Toast";

interface OfflineContextValue {
  isOffline: boolean;
  pendingCount: number;
  isSyncing: boolean;
  lastSyncResult: { synced: number; failed: number } | null;
  syncNow: () => Promise<void>;
}

const OfflineContext = createContext<OfflineContextValue>({
  isOffline: false,
  pendingCount: 0,
  isSyncing: false,
  lastSyncResult: null,
  syncNow: async () => {},
});

export function useOffline() {
  return useContext(OfflineContext);
}

export function OfflineProvider({ children }: { children: ReactNode }) {
  const { showToast } = useToast();
  const [isOfflineState, setIsOfflineState] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncResult, setLastSyncResult] = useState<{ synced: number; failed: number } | null>(null);

  // Update online/offline status
  useEffect(() => {
    const updateStatus = () => {
      setIsOfflineState(!isOnline());
      setPendingCount(getPendingCount());
    };

    updateStatus();

    window.addEventListener("online", updateStatus);
    window.addEventListener("offline", updateStatus);

    // Poll pending count periodically
    const interval = setInterval(() => {
      setPendingCount(getPendingCount());
    }, 5000);

    return () => {
      window.removeEventListener("online", updateStatus);
      window.removeEventListener("offline", updateStatus);
      clearInterval(interval);
    };
  }, []);

  // Setup auto-sync when coming back online
  useEffect(() => {
    const cleanup = setupOfflineSyncListeners((result) => {
      setLastSyncResult(result);
      setPendingCount(getPendingCount());
      if (result.synced > 0) {
        showToast(`Synced ${result.synced} change${result.synced !== 1 ? "s" : ""}`);
      }
    });

    return cleanup;
  }, [showToast]);

  const syncNow = useCallback(async () => {
    if (isSyncing || !isOnline()) return;

    setIsSyncing(true);
    const result = await syncPendingOperations();
    setLastSyncResult(result);
    setPendingCount(getPendingCount());
    setIsSyncing(false);
    if (result.synced > 0) {
      showToast(`Synced ${result.synced} change${result.synced !== 1 ? "s" : ""}`);
    }
  }, [isSyncing, showToast]);

  return (
    <OfflineContext.Provider
      value={{
        isOffline: isOfflineState,
        pendingCount,
        isSyncing,
        lastSyncResult,
        syncNow,
      }}
    >
      {children}
      {/* Offline indicator banner */}
      {isOfflineState && (
        <div className="fixed left-4 right-4 z-50 rounded-xl bg-amber-500 px-4 py-3 text-center text-sm font-medium text-white shadow-lg" style={{ bottom: "calc(5rem + env(safe-area-inset-bottom) + 0.75rem)" }}>
          <div className="flex items-center justify-center gap-2">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              className="h-4 w-4"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
              />
            </svg>
            You&apos;re offline. Changes will sync when connected.
          </div>
        </div>
      )}
      {/* Pending sync indicator */}
      {!isOfflineState && pendingCount > 0 && (
        <div className="fixed left-4 right-4 z-50 rounded-xl bg-blue-500 px-4 py-3 text-center text-sm font-medium text-white shadow-lg" style={{ bottom: "calc(5rem + env(safe-area-inset-bottom) + 0.75rem)" }}>
          <div className="flex items-center justify-center gap-2">
            {isSyncing ? (
              <>
                <svg
                  className="h-4 w-4 animate-spin"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                Syncing {pendingCount} change{pendingCount !== 1 ? "s" : ""}...
              </>
            ) : (
              <>
                <button onClick={syncNow} className="underline">
                  Sync {pendingCount} pending change{pendingCount !== 1 ? "s" : ""}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </OfflineContext.Provider>
  );
}
