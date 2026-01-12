"use client";

import { SWRConfig } from "swr";
import type { ReactNode } from "react";

export function SWRProvider({ children }: { children: ReactNode }) {
  return (
    <SWRConfig
      value={{
        // Keep data fresh but don't refetch too aggressively
        revalidateOnFocus: false,
        revalidateOnReconnect: true,
        // Dedupe requests within 5 seconds
        dedupingInterval: 5000,
        // Keep previous data while fetching new data (prevents loading flash)
        keepPreviousData: true,
        // Don't retry on error
        shouldRetryOnError: false,
      }}
    >
      {children}
    </SWRConfig>
  );
}
