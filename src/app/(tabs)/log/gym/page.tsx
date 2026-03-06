"use client";

import { useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useLocalDate } from "@/hooks/useLocalDate";
import { useGymSessions } from "@/hooks/data";
import { ListPageSkeleton } from "@/components/Skeleton";
import { SwipeableItem } from "@/components/SwipeableItem";
import { useToast } from "@/components/Toast";
import { getHumanError } from "@/lib/errors";
import { Modal } from "@/components/Modal";

type FilterPeriod = "week" | "month" | "year";

export default function GymPage() {
  const router = useRouter();
  const localDate = useLocalDate();
  const [filter, setFilter] = useState<FilterPeriod>("month");
  const [error, setError] = useState<string | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newSessionDate, setNewSessionDate] = useState(localDate);
  const [newSessionNotes, setNewSessionNotes] = useState("");
  const [addingSession, setAddingSession] = useState(false);

  // Edit modal state
  const [editingSession, setEditingSession] = useState<{
    id: string;
    date: string;
    notes: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());
  const pendingDeleteRef = useRef<{ id: string; timeout: ReturnType<typeof setTimeout> } | null>(null);
  const { showToast } = useToast();

  const {
    sessions: rawSessions,
    isLoading: loading,
    addSession: addSessionMutation,
    updateSession: updateSessionMutation,
    deleteSession: deleteSessionMutation,
  } = useGymSessions(filter);

  const sessions = rawSessions.filter((s) => !hiddenIds.has(s.id));

  const handleAddSession = async () => {
    if (!newSessionDate) return;

    setAddingSession(true);
    const { error } = await addSessionMutation(newSessionDate, newSessionNotes);

    if (error) {
      setError(getHumanError(error));
    } else {
      setNewSessionDate(localDate);
      setNewSessionNotes("");
      setShowAddModal(false);
      showToast("Session logged");
    }
    setAddingSession(false);
  };

  const handleDeleteSession = useCallback((id: string) => {
    // Cancel any existing pending delete
    if (pendingDeleteRef.current) {
      clearTimeout(pendingDeleteRef.current.timeout);
      // Execute the previous pending delete immediately
      const prevId = pendingDeleteRef.current.id;
      deleteSessionMutation(prevId);
    }

    // Hide from UI immediately
    setHiddenIds((prev) => new Set(prev).add(id));
    setDeleteId(null);

    // Set timeout for actual delete
    const timeout = setTimeout(() => {
      deleteSessionMutation(id);
      setHiddenIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      pendingDeleteRef.current = null;
    }, 5000);

    pendingDeleteRef.current = { id, timeout };

    // Show undo toast
    showToast("Session deleted", "undo", {
      duration: 5000,
      onUndo: () => {
        if (pendingDeleteRef.current?.id === id) {
          clearTimeout(pendingDeleteRef.current.timeout);
          pendingDeleteRef.current = null;
        }
        setHiddenIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      },
    });
  }, [deleteSessionMutation, showToast]);

  const handleUpdateSession = async () => {
    if (!editingSession) return;

    setSaving(true);
    const { error } = await updateSessionMutation(editingSession.id, editingSession.date, editingSession.notes);

    if (error) {
      setError(getHumanError(error));
    } else {
      setEditingSession(null);
    }
    setSaving(false);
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
        <button
          type="button"
          onClick={() => router.back()}
          className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
          </svg>
        </button>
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
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/30 px-6 py-12 text-center">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-purple-500/10">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-7 w-7 text-purple-500">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 7.5h-.75a1.5 1.5 0 0 0-1.5 1.5v6a1.5 1.5 0 0 0 1.5 1.5h.75m10.5-9h.75a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1-1.5 1.5h-.75M6.75 7.5v9m10.5-9v9m-10.5-4.5h10.5" />
              </svg>
            </div>
            <h3 className="mb-1 text-base font-semibold">No gym sessions yet</h3>
            <p className="mb-4 text-sm text-muted-foreground">Log your workouts to track progress.</p>
            <button
              type="button"
              onClick={() => { setNewSessionDate(localDate); setShowAddModal(true); }}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Log Workout
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {sessions.map((session) => (
              <SwipeableItem key={session.id} onDelete={() => setDeleteId(session.id)}>
                <div
                  onClick={() => setEditingSession({ id: session.id, date: session.session_date, notes: session.notes || "" })}
                  className="flex cursor-pointer items-start justify-between rounded-xl border border-border bg-card px-4 py-4 transition-colors hover:bg-muted/50">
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
              </SwipeableItem>
            ))}
          </div>
        )}
      </section>

      {/* Add Modal */}
      <Modal open={showAddModal} onClose={() => { setShowAddModal(false); setNewSessionNotes(""); }} title="Log Gym Session">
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
            onClick={() => { setShowAddModal(false); setNewSessionNotes(""); }}
            className="flex-1 rounded-xl border border-border py-3 font-medium hover:bg-muted"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleAddSession}
            disabled={!newSessionDate || addingSession}
            className="flex-1 rounded-xl bg-primary py-3 font-medium text-primary-foreground disabled:opacity-50"
          >
            {addingSession ? "Saving..." : "Log Session"}
          </button>
        </div>
      </Modal>

      {/* Edit Modal */}
      <Modal open={!!editingSession} onClose={() => setEditingSession(null)} title="Edit Session">
        {editingSession && (
          <>
            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium text-muted-foreground">Date</label>
              <input
                type="date"
                value={editingSession.date}
                onChange={(e) => setEditingSession({ ...editingSession, date: e.target.value })}
                max={localDate}
                className="h-12 w-full min-w-0 appearance-none rounded-xl border border-border bg-background px-4 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium text-muted-foreground">Notes (optional)</label>
              <textarea
                value={editingSession.notes}
                onChange={(e) => setEditingSession({ ...editingSession, notes: e.target.value })}
                placeholder="What did you work on?"
                rows={3}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setEditingSession(null)}
                className="flex-1 rounded-xl border border-border py-3 font-medium hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleUpdateSession}
                disabled={!editingSession.date || saving}
                className="flex-1 rounded-xl bg-primary py-3 font-medium text-primary-foreground disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </>
        )}
      </Modal>

      {/* Delete Modal */}
      <Modal open={!!deleteId} onClose={() => setDeleteId(null)} title="Delete Session?">
        <p className="mb-4 text-sm text-muted-foreground">This will permanently delete this gym session.</p>
        <div className="flex gap-3">
          <button type="button" onClick={() => setDeleteId(null)} className="flex-1 rounded-xl border border-border py-3 font-medium hover:bg-muted">Cancel</button>
          <button type="button" onClick={() => deleteId && handleDeleteSession(deleteId)} className="flex-1 rounded-xl bg-red-500 py-3 font-medium text-white">
            Delete
          </button>
        </div>
      </Modal>
    </div>
  );
}
