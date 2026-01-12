"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useLocalDate, getWeekStartDate } from "@/hooks/useLocalDate";
import type { GymSession } from "@/lib/supabase/types";
import { ListPageSkeleton } from "@/components/Skeleton";

type FilterPeriod = "week" | "month" | "year";

export default function GymPage() {
  const { user } = useAuth();
  const localDate = useLocalDate();
  const [sessions, setSessions] = useState<GymSession[]>([]);
  const [filter, setFilter] = useState<FilterPeriod>("month");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newSessionDate, setNewSessionDate] = useState(localDate);
  const [newSessionNotes, setNewSessionNotes] = useState("");
  const [addingSession, setAddingSession] = useState(false);

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const getDateRange = useCallback(() => {
    const [year, month] = localDate.split("-").map(Number);

    switch (filter) {
      case "week":
        return { start: getWeekStartDate(localDate), end: localDate };
      case "month":
        const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;
        return { start: monthStart, end: localDate };
      case "year":
        return { start: `${year}-01-01`, end: `${year}-12-31` };
      default:
        return { start: localDate, end: localDate };
    }
  }, [localDate, filter]);

  const fetchSessions = useCallback(async () => {
    if (!user) return;

    try {
      const { start, end } = getDateRange();

      const { data, error: fetchError } = await supabase
        .from("gym_sessions")
        .select("*")
        .eq("user_id", user.id)
        .gte("session_date", start)
        .lte("session_date", end)
        .order("session_date", { ascending: false });

      if (fetchError) throw fetchError;
      setSessions(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch sessions");
    }
  }, [user, getDateRange]);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await fetchSessions();
      setLoading(false);
    };
    init();
  }, [fetchSessions]);

  const addSession = async () => {
    if (!user || !newSessionDate) return;

    setAddingSession(true);
    try {
      const { data, error: insertError } = await supabase
        .from("gym_sessions")
        .upsert(
          {
            user_id: user.id,
            session_date: newSessionDate,
            notes: newSessionNotes.trim() || null,
          },
          { onConflict: "user_id,session_date" }
        )
        .select()
        .single();

      if (insertError) throw insertError;

      // Update local state
      setSessions((prev) => {
        const filtered = prev.filter((s) => s.session_date !== newSessionDate);
        return [data, ...filtered].sort(
          (a, b) => new Date(b.session_date).getTime() - new Date(a.session_date).getTime()
        );
      });
      setNewSessionDate(localDate);
      setNewSessionNotes("");
      setShowAddModal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add session");
    }
    setAddingSession(false);
  };

  const deleteSession = async (id: string) => {
    if (!user) return;

    setDeleting(true);
    try {
      const { error: deleteError } = await supabase
        .from("gym_sessions")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);

      if (deleteError) throw deleteError;

      setSessions((prev) => prev.filter((s) => s.id !== id));
      setDeleteId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete session");
    }
    setDeleting(false);
  };

  const filterLabels: Record<FilterPeriod, string> = {
    week: "Week",
    month: "Month",
    year: "Year",
  };

  const formatDate = (dateStr: string) => {
    const [year, month, day] = dateStr.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  if (loading) {
    return <ListPageSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href="/log"
          className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
          </svg>
        </Link>
        <div className="flex-1">
          <h2 className="text-xl font-semibold">Gym Sessions</h2>
        </div>
        <button
          type="button"
          onClick={() => {
            setNewSessionDate(localDate);
            setNewSessionNotes("");
            setShowAddModal(true);
          }}
          className="flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Log
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 rounded-xl bg-muted p-1">
        {(Object.keys(filterLabels) as FilterPeriod[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              filter === key
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {filterLabels[key]}
          </button>
        ))}
      </div>

      {/* Summary */}
      <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
        <span className="text-sm text-muted-foreground">
          {filter === "week" ? "This week" : filter === "month" ? "This month" : "This year"}
        </span>
        <span className="text-lg font-bold text-purple-500">{sessions.length} session{sessions.length !== 1 ? "s" : ""}</span>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
          {error}
          <button onClick={() => setError(null)} className="ml-2 underline">Dismiss</button>
        </div>
      )}

      {/* Session list */}
      <section>
        {sessions.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            <p className="text-muted-foreground">No gym sessions logged yet.</p>
            <button
              type="button"
              onClick={() => {
                setNewSessionDate(localDate);
                setShowAddModal(true);
              }}
              className="mt-3 text-sm text-primary hover:underline"
            >
              Log your first workout
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {sessions.map((session) => (
              <div key={session.id} className="group relative">
                <div className="flex items-start justify-between rounded-xl border border-border bg-card px-4 py-4 transition-colors hover:bg-muted">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-card-foreground">{formatDate(session.session_date)}</span>
                      {session.session_date === localDate && (
                        <span className="rounded-full bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-700 dark:bg-purple-950 dark:text-purple-300">
                          Today
                        </span>
                      )}
                    </div>
                    {session.notes && (
                      <p className="mt-1 text-sm text-muted-foreground">{session.notes}</p>
                    )}
                  </div>
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-100 dark:bg-purple-950">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4 text-purple-600 dark:text-purple-400">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                    </svg>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteId(session.id)}
                  className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-3.5 w-3.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl">
            <h3 className="mb-4 text-lg font-semibold">Log Gym Session</h3>
            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium text-muted-foreground">Date</label>
              <input
                type="date"
                value={newSessionDate}
                onChange={(e) => setNewSessionDate(e.target.value)}
                max={localDate}
                className="h-12 w-full min-w-0 appearance-none rounded-xl border border-border bg-background px-4 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium text-muted-foreground">Notes (optional)</label>
              <textarea
                value={newSessionNotes}
                onChange={(e) => setNewSessionNotes(e.target.value)}
                placeholder="What did you work on?"
                rows={3}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  setNewSessionNotes("");
                }}
                className="flex-1 rounded-xl border border-border py-3 font-medium hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={addSession}
                disabled={!newSessionDate || addingSession}
                className="flex-1 rounded-xl bg-primary py-3 font-medium text-primary-foreground disabled:opacity-50"
              >
                {addingSession ? "Saving..." : "Log Session"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl">
            <h3 className="mb-2 text-lg font-semibold">Delete Session?</h3>
            <p className="mb-4 text-sm text-muted-foreground">This will permanently delete this gym session.</p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setDeleteId(null)} className="flex-1 rounded-xl border border-border py-3 font-medium hover:bg-muted">Cancel</button>
              <button type="button" onClick={() => deleteSession(deleteId)} disabled={deleting} className="flex-1 rounded-xl bg-red-500 py-3 font-medium text-white disabled:opacity-50">
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
