"use client";

import { supabase } from "@/lib/supabase/client";

// Types for offline sync
interface PendingOperation {
  id: string;
  operation_type: "INSERT" | "UPDATE" | "DELETE" | "UPSERT";
  table_name: string;
  record_id: string | null;
  payload: Record<string, unknown>;
  created_at: string;
  conflict_columns?: string;
}

const OFFLINE_QUEUE_KEY = "reps_tracker_offline_queue";

// Check if we're online
export function isOnline(): boolean {
  if (typeof window === "undefined") return true;
  return navigator.onLine;
}

// Get pending operations from localStorage
export function getPendingOperations(): PendingOperation[] {
  if (typeof window === "undefined") return [];
  const stored = localStorage.getItem(OFFLINE_QUEUE_KEY);
  return stored ? JSON.parse(stored) : [];
}

// Save pending operations to localStorage
function savePendingOperations(operations: PendingOperation[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(operations));
}

// Add an operation to the offline queue
export function queueOfflineOperation(
  operation: Omit<PendingOperation, "id" | "created_at">
): PendingOperation {
  const newOp: PendingOperation = {
    ...operation,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  };

  const pending = getPendingOperations();
  pending.push(newOp);
  savePendingOperations(pending);

  return newOp;
}

// Remove an operation from the queue
export function removeFromQueue(id: string): void {
  const pending = getPendingOperations();
  const filtered = pending.filter((op) => op.id !== id);
  savePendingOperations(filtered);
}

// Clear all pending operations
export function clearQueue(): void {
  savePendingOperations([]);
}

// Valid table names for type safety
type TableName = "exercises" | "daily_totals" | "goals" | "gym_sessions" | "runs" | "activities" | "activity_types" | "fitness_goals" | "user_profiles" | "weekly_reschedules" | "offline_sync_queue";

// Execute a single operation
async function executeOperation(op: PendingOperation): Promise<{ success: boolean; error?: string }> {
  try {
    const { operation_type, table_name, record_id, payload, conflict_columns } = op;
    const tableName = table_name as TableName;

    switch (operation_type) {
      case "INSERT": {
        const { error } = await supabase.from(tableName).insert(payload as never);
        if (error) return { success: false, error: error.message };
        break;
      }
      case "UPDATE": {
        if (!record_id) return { success: false, error: "No record_id for UPDATE" };
        const { error } = await supabase
          .from(tableName)
          .update(payload as never)
          .eq("id", record_id);
        if (error) return { success: false, error: error.message };
        break;
      }
      case "DELETE": {
        if (!record_id) return { success: false, error: "No record_id for DELETE" };
        const { error } = await supabase
          .from(tableName)
          .delete()
          .eq("id", record_id);
        if (error) return { success: false, error: error.message };
        break;
      }
      case "UPSERT": {
        const { error } = await supabase
          .from(tableName)
          .upsert(payload as never, conflict_columns ? { onConflict: conflict_columns } : undefined);
        if (error) return { success: false, error: error.message };
        break;
      }
      default:
        return { success: false, error: `Unknown operation type: ${operation_type}` };
    }

    return { success: true };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}

// Sync all pending operations
export async function syncPendingOperations(): Promise<{
  synced: number;
  failed: number;
  errors: string[];
}> {
  if (!isOnline()) {
    return { synced: 0, failed: 0, errors: ["Device is offline"] };
  }

  const pending = getPendingOperations();
  let synced = 0;
  let failed = 0;
  const errors: string[] = [];
  const remainingOps: PendingOperation[] = [];

  for (const op of pending) {
    const result = await executeOperation(op);
    if (result.success) {
      synced++;
    } else {
      failed++;
      if (result.error) errors.push(`${op.table_name}: ${result.error}`);
      // Keep failed operations in queue for retry
      remainingOps.push(op);
    }
  }

  savePendingOperations(remainingOps);
  return { synced, failed, errors };
}

// Wrapper for Supabase operations that handles offline mode
export async function offlineAwareOperation<T>(
  operation: () => Promise<{ data: T | null; error: { message: string } | null }>,
  offlineData: {
    operation_type: PendingOperation["operation_type"];
    table_name: string;
    record_id?: string | null;
    payload: Record<string, unknown>;
    conflict_columns?: string;
  },
  optimisticReturn?: T
): Promise<{ data: T | null; error: { message: string } | null; queued?: boolean }> {
  if (isOnline()) {
    const result = await operation();
    return result;
  }

  // Queue for later sync
  queueOfflineOperation({
    operation_type: offlineData.operation_type,
    table_name: offlineData.table_name,
    record_id: offlineData.record_id || null,
    payload: offlineData.payload,
    conflict_columns: offlineData.conflict_columns,
  });

  // Return optimistic data if provided
  return {
    data: optimisticReturn ?? null,
    error: null,
    queued: true,
  };
}

// Set up online/offline listeners
export function setupOfflineSyncListeners(onSync?: (result: { synced: number; failed: number }) => void): () => void {
  if (typeof window === "undefined") return () => {};

  const handleOnline = async () => {
    const pending = getPendingOperations();
    if (pending.length > 0) {
      const result = await syncPendingOperations();
      onSync?.(result);
    }
  };

  window.addEventListener("online", handleOnline);

  return () => {
    window.removeEventListener("online", handleOnline);
  };
}

// Get count of pending operations
export function getPendingCount(): number {
  return getPendingOperations().length;
}
