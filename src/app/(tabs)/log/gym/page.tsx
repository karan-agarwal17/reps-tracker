"use client";

import { useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useLocalDate } from "@/hooks/useLocalDate";
import { useGymSessions } from "@/hooks/data";
import { ListPageSkeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { getHumanError } from "@/lib/errors";
import { Modal } from "@/components/ui/Modal";

import GymFormModal from "./_components/GymFormModal";
import GymSessionList from "./_components/GymSessionList";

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
    if (pendingDeleteRef.current) {
      clearTimeout(pendingDeleteRef.current.timeout);
      const prevId = pendingDeleteRef.current.id;
      deleteSessionMutation(prevId);
    }

    setHiddenIds((prev) => new Set(prev).add(id));
    setDeleteId(null);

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
        <GymSessionList
          sessions={sessions}
          localDate={localDate}
          onEdit={setEditingSession}
          onDelete={(id) => setDeleteId(id)}
          onAddClick={() => { setNewSessionDate(localDate); setShowAddModal(true); }}
        />
      </section>

      {/* Add Modal */}
      <GymFormModal
        open={showAddModal}
        onClose={() => { setShowAddModal(false); setNewSessionNotes(""); }}
        title="Log Gym Session"
        date={newSessionDate}
        onDateChange={setNewSessionDate}
        maxDate={localDate}
        notes={newSessionNotes}
        onNotesChange={setNewSessionNotes}
        onSubmit={handleAddSession}
        submitLabel="Log Session"
        submitting={addingSession}
      />

      {/* Edit Modal */}
      {editingSession && (
        <GymFormModal
          open={!!editingSession}
          onClose={() => setEditingSession(null)}
          title="Edit Session"
          date={editingSession.date}
          onDateChange={(date) => setEditingSession({ ...editingSession, date })}
          maxDate={localDate}
          notes={editingSession.notes}
          onNotesChange={(notes) => setEditingSession({ ...editingSession, notes })}
          onSubmit={handleUpdateSession}
          submitLabel="Save Changes"
          submitting={saving}
        />
      )}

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
