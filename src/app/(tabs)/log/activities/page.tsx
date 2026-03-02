"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useLocalDate, getWeekStartDate } from "@/hooks/useLocalDate";
import type { Activity, ActivityType } from "@/lib/supabase/types";
import { ListPageSkeleton } from "@/components/Skeleton";
import { SwipeableItem } from "@/components/SwipeableItem";
import { useToast } from "@/components/Toast";

type FilterPeriod = "week" | "month" | "year";
type SortBy = "date" | "recently_added";

// Default activity types with their specific field configurations
const DEFAULT_ACTIVITY_CONFIGS: Record<string, {
  subtypes?: { value: string; label: string; needsTime?: boolean; needsHoles?: boolean }[];
  needsTime?: boolean;
  needsDistance?: boolean;
  matchTypes?: { value: string; label: string }[];
}> = {
  Golf: {
    subtypes: [
      { value: "simulator", label: "Simulator", needsTime: true },
      { value: "range", label: "Range", needsTime: true },
      { value: "course", label: "Course", needsHoles: true },
    ],
  },
  Badminton: {
    needsTime: true,
    matchTypes: [
      { value: "singles", label: "Singles" },
      { value: "doubles", label: "Doubles" },
      { value: "mixed", label: "Mixed" },
    ],
  },
  Swimming: { needsTime: true },
  Hiking: { needsTime: true, needsDistance: true },
  Soccer: { needsTime: true },
  Other: { needsTime: true },
};

const DEFAULT_TYPES = ["Golf", "Badminton", "Swimming", "Hiking", "Soccer", "Other"];

// Emoji icons for default activity types
const DEFAULT_TYPE_ICONS: Record<string, string> = {
  Golf: "⛳",
  Badminton: "🏸",
  Swimming: "🏊",
  Hiking: "🥾",
  Soccer: "⚽",
  Other: "⭐",
};

export default function ActivitiesPage() {
  const router = useRouter();
  const { user } = useAuth();
  const localDate = useLocalDate();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [activityTypes, setActivityTypes] = useState<ActivityType[]>([]);
  const [filter, setFilter] = useState<FilterPeriod>("month");
  const [sortBy, setSortBy] = useState<SortBy>("date");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add activity modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newActivityDate, setNewActivityDate] = useState(localDate);
  const [newActivityType, setNewActivityType] = useState("");
  const [newActivitySubtype, setNewActivitySubtype] = useState("");
  const [newActivityMatchType, setNewActivityMatchType] = useState("");
  const [newActivityDuration, setNewActivityDuration] = useState("");
  const [newActivityDistance, setNewActivityDistance] = useState("");
  const [newActivityHoles, setNewActivityHoles] = useState("");
  const [newActivityNotes, setNewActivityNotes] = useState("");
  const [addingActivity, setAddingActivity] = useState(false);

  // Add type modal state
  const [showAddTypeModal, setShowAddTypeModal] = useState(false);
  const [newTypeName, setNewTypeName] = useState("");
  const [addingType, setAddingType] = useState(false);

  // Edit activity modal state
  const [editingActivity, setEditingActivity] = useState<{
    id: string;
    date: string;
    type: string;
    subtype: string;
    matchType: string;
    duration: string;
    distance: string;
    holes: string;
    notes: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  // Delete states
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteTypeId, setDeleteTypeId] = useState<string | null>(null);
  const [deletingType, setDeletingType] = useState(false);
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());
  const pendingDeleteRef = useRef<{ id: string; timeout: ReturnType<typeof setTimeout> } | null>(null);
  const { showToast } = useToast();

  // Manage types view
  const [showManageTypes, setShowManageTypes] = useState(false);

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

  const fetchActivityTypes = useCallback(async () => {
    if (!user) return;

    try {
      const { data, error: fetchError } = await supabase
        .from("activity_types")
        .select("*")
        .eq("user_id", user.id)
        .order("sort_order", { ascending: true });

      if (fetchError) throw fetchError;

      // If no activity types exist, seed default ones
      if (!data || data.length === 0) {
        const defaultTypes = DEFAULT_TYPES.map((name, index) => ({
          user_id: user.id,
          name,
          icon: DEFAULT_TYPE_ICONS[name] || "⭐",
          sort_order: index,
        }));

        const { data: seeded, error: seedError } = await supabase
          .from("activity_types")
          .insert(defaultTypes)
          .select();

        if (seedError) throw seedError;
        setActivityTypes(seeded || []);
      } else {
        setActivityTypes(data);
      }
    } catch (err) {
      console.error("Failed to fetch activity types:", err);
    }
  }, [user]);

  const fetchActivities = useCallback(async () => {
    if (!user) return;

    try {
      const { start, end } = getDateRange();

      const { data, error: fetchError } = await supabase
        .from("activities")
        .select("*")
        .eq("user_id", user.id)
        .gte("activity_date", start)
        .lte("activity_date", end);

      if (fetchError) throw fetchError;
      setActivities(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch activities");
    }
  }, [user, getDateRange]);

  // Filtered and sorted activities
  const filteredActivities = useMemo(() => {
    let result = activities.filter((a) => !hiddenIds.has(a.id));

    // Apply category filter
    if (categoryFilter !== "all") {
      result = result.filter((a) => a.activity_type === categoryFilter);
    }

    // Apply sort
    if (sortBy === "date") {
      result.sort((a, b) => new Date(b.activity_date).getTime() - new Date(a.activity_date).getTime());
    } else {
      result.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }

    return result;
  }, [activities, categoryFilter, sortBy, hiddenIds]);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await fetchActivityTypes();
      await fetchActivities();
      setLoading(false);
    };
    init();
  }, [fetchActivityTypes, fetchActivities]);

  const currentConfig = useMemo(() => {
    return DEFAULT_ACTIVITY_CONFIGS[newActivityType] || { needsTime: true };
  }, [newActivityType]);

  const showTimeField = useMemo(() => {
    if (currentConfig.subtypes) {
      const subtype = currentConfig.subtypes.find((s) => s.value === newActivitySubtype);
      return subtype?.needsTime || false;
    }
    return currentConfig.needsTime || false;
  }, [currentConfig, newActivitySubtype]);

  const showHolesField = useMemo(() => {
    if (currentConfig.subtypes) {
      const subtype = currentConfig.subtypes.find((s) => s.value === newActivitySubtype);
      return subtype?.needsHoles || false;
    }
    return false;
  }, [currentConfig, newActivitySubtype]);

  // Computed config for edit modal
  const editConfig = useMemo(() => {
    return DEFAULT_ACTIVITY_CONFIGS[editingActivity?.type || ""] || { needsTime: true };
  }, [editingActivity?.type]);

  const editShowTimeField = useMemo(() => {
    if (editConfig.subtypes) {
      const subtype = editConfig.subtypes.find((s) => s.value === editingActivity?.subtype);
      return subtype?.needsTime || false;
    }
    return editConfig.needsTime || false;
  }, [editConfig, editingActivity?.subtype]);

  const editShowHolesField = useMemo(() => {
    if (editConfig.subtypes) {
      const subtype = editConfig.subtypes.find((s) => s.value === editingActivity?.subtype);
      return subtype?.needsHoles || false;
    }
    return false;
  }, [editConfig, editingActivity?.subtype]);

  const addActivity = async () => {
    if (!user || !newActivityDate || !newActivityType) return;

    setAddingActivity(true);
    try {
      const activityTypeRecord = activityTypes.find((t) => t.name === newActivityType);

      const { data, error: insertError } = await supabase
        .from("activities")
        .insert({
          user_id: user.id,
          activity_date: newActivityDate,
          activity_type: newActivityType,
          activity_type_id: activityTypeRecord?.id || null,
          subtype: newActivitySubtype || (newActivityMatchType || null),
          duration_minutes: newActivityDuration ? parseInt(newActivityDuration) : null,
          distance_miles: newActivityDistance ? parseFloat(newActivityDistance) : null,
          holes: newActivityHoles ? parseInt(newActivityHoles) : null,
          notes: newActivityNotes.trim() || null,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      setActivities((prev) =>
        [data, ...prev].sort(
          (a, b) => new Date(b.activity_date).getTime() - new Date(a.activity_date).getTime()
        )
      );
      resetForm();
      setShowAddModal(false);
      showToast("Activity logged");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add activity");
    }
    setAddingActivity(false);
  };

  const deleteActivity = useCallback((id: string) => {
    if (!user) return;

    if (pendingDeleteRef.current) {
      clearTimeout(pendingDeleteRef.current.timeout);
      const prevId = pendingDeleteRef.current.id;
      supabase.from("activities").delete().eq("id", prevId).eq("user_id", user.id);
    }

    setHiddenIds((prev) => new Set(prev).add(id));
    setDeleteId(null);

    const timeout = setTimeout(async () => {
      try {
        const { error: deleteError } = await supabase
          .from("activities")
          .delete()
          .eq("id", id)
          .eq("user_id", user.id);

        if (deleteError) throw deleteError;
        setActivities((prev) => prev.filter((a) => a.id !== id));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to delete activity");
      }
      setHiddenIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      pendingDeleteRef.current = null;
    }, 5000);

    pendingDeleteRef.current = { id, timeout };

    showToast("Activity deleted", "undo", {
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
  }, [user, showToast]);

  const addActivityType = async () => {
    if (!user || !newTypeName.trim()) return;

    setAddingType(true);
    try {
      const { data, error: insertError } = await supabase
        .from("activity_types")
        .insert({
          user_id: user.id,
          name: newTypeName.trim(),
          sort_order: activityTypes.length,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      setActivityTypes((prev) => [...prev, data]);
      setNewTypeName("");
      setShowAddTypeModal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add activity type");
    }
    setAddingType(false);
  };

  const deleteActivityType = async (id: string) => {
    if (!user) return;

    setDeletingType(true);
    try {
      const { error: deleteError } = await supabase
        .from("activity_types")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);

      if (deleteError) throw deleteError;

      setActivityTypes((prev) => prev.filter((t) => t.id !== id));
      setDeleteTypeId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete activity type");
    }
    setDeletingType(false);
  };

  const updateActivity = async () => {
    if (!user || !editingActivity) return;

    setSaving(true);
    try {
      const activityTypeRecord = activityTypes.find((t) => t.name === editingActivity.type);

      // Determine the subtype value based on the activity type
      const subtypeValue = editingActivity.subtype || editingActivity.matchType || null;

      const { data, error: updateError } = await supabase
        .from("activities")
        .update({
          activity_date: editingActivity.date,
          activity_type: editingActivity.type,
          activity_type_id: activityTypeRecord?.id || null,
          subtype: subtypeValue,
          duration_minutes: editingActivity.duration ? parseInt(editingActivity.duration) : null,
          distance_miles: editingActivity.distance ? parseFloat(editingActivity.distance) : null,
          holes: editingActivity.holes ? parseInt(editingActivity.holes) : null,
          notes: editingActivity.notes.trim() || null,
        })
        .eq("id", editingActivity.id)
        .eq("user_id", user.id)
        .select()
        .single();

      if (updateError) throw updateError;

      setActivities((prev) =>
        prev.map((a) => (a.id === editingActivity.id ? data : a))
      );
      setEditingActivity(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update activity");
    }
    setSaving(false);
  };

  const resetForm = () => {
    setNewActivityDate(localDate);
    setNewActivityType(activityTypes[0]?.name || "");
    setNewActivitySubtype("");
    setNewActivityMatchType("");
    setNewActivityDuration("");
    setNewActivityDistance("");
    setNewActivityHoles("");
    setNewActivityNotes("");
  };

  const filterLabels: Record<FilterPeriod, string> = {
    week: "Week",
    month: "Month",
    year: "Year",
  };

  const activityCount = useMemo(() => filteredActivities.length, [filteredActivities]);

  const totalMinutes = useMemo(() => {
    return filteredActivities.reduce((sum, a) => sum + (a.duration_minutes || 0), 0);
  }, [filteredActivities]);

  // Get unique activity types from the data for category filter
  const availableCategories = useMemo(() => {
    const types = new Set(activities.map((a) => a.activity_type));
    return Array.from(types).sort();
  }, [activities]);

  const formatDate = (dateStr: string) => {
    const [year, month, day] = dateStr.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  const formatDuration = (minutes: number) => {
    if (minutes < 60) return `${minutes}min`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  const getActivityDetails = (activity: Activity) => {
    const parts: string[] = [];
    if (activity.subtype) {
      parts.push(activity.subtype.charAt(0).toUpperCase() + activity.subtype.slice(1));
    }
    if (activity.holes) {
      parts.push(`${activity.holes} holes`);
    }
    if (activity.distance_miles) {
      parts.push(`${activity.distance_miles} mi`);
    }
    if (activity.duration_minutes) {
      parts.push(formatDuration(activity.duration_minutes));
    }
    return parts.join(" · ");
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
          className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
          </svg>
        </button>
        <div className="flex-1">
          <h2 className="text-xl font-semibold">Activities</h2>
        </div>
        <button
          type="button"
          onClick={() => setShowManageTypes(true)}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          title="Manage activity types"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => {
            resetForm();
            if (activityTypes.length > 0) {
              setNewActivityType(activityTypes[0].name);
            }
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

      {/* Sort and Category Filter */}
      <div className="flex gap-3">
        {/* Sort By */}
        <div className="flex-1">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortBy)}
            className="h-10 w-full rounded-lg border border-border bg-card px-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="date">Sort: Date</option>
            <option value="recently_added">Sort: Recently Added</option>
          </select>
        </div>

        {/* Category Filter */}
        <div className="flex-1">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-10 w-full rounded-lg border border-border bg-card px-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="all">All Categories</option>
            {availableCategories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary */}
      <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
        <span className="text-sm text-muted-foreground">
          {filter === "week" ? "This week" : filter === "month" ? "This month" : "This year"}
        </span>
        <div className="text-right">
          <span className="text-lg font-bold text-orange-500">{activityCount} activit{activityCount !== 1 ? "ies" : "y"}</span>
          {totalMinutes > 0 && (
            <span className="ml-2 text-sm text-muted-foreground">({formatDuration(totalMinutes)})</span>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
          {error}
          <button onClick={() => setError(null)} className="ml-2 underline">Dismiss</button>
        </div>
      )}

      {/* Activity list */}
      <section>
        {filteredActivities.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            <p className="text-muted-foreground">
              {activities.length === 0 ? "No activities logged yet." : "No activities match your filter."}
            </p>
            {activities.length === 0 && (
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  if (activityTypes.length > 0) {
                    setNewActivityType(activityTypes[0].name);
                  }
                  setShowAddModal(true);
                }}
                className="mt-3 text-sm text-primary hover:underline"
              >
                Log your first activity
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {filteredActivities.map((activity) => (
              <SwipeableItem key={activity.id} onDelete={() => setDeleteId(activity.id)}>
                <div
                  onClick={() => {
                    // Determine if subtype is a match type or activity subtype
                    const config = DEFAULT_ACTIVITY_CONFIGS[activity.activity_type];
                    const isMatchType = config?.matchTypes?.some((mt) => mt.value === activity.subtype);
                    setEditingActivity({
                      id: activity.id,
                      date: activity.activity_date,
                      type: activity.activity_type,
                      subtype: isMatchType ? "" : (activity.subtype || ""),
                      matchType: isMatchType ? (activity.subtype || "") : "",
                      duration: activity.duration_minutes ? String(activity.duration_minutes) : "",
                      distance: activity.distance_miles ? String(activity.distance_miles) : "",
                      holes: activity.holes ? String(activity.holes) : "",
                      notes: activity.notes || "",
                    });
                  }}
                  className="flex cursor-pointer items-start justify-between rounded-xl border border-border bg-card px-4 py-4 transition-colors hover:bg-muted/50">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-card-foreground">{activity.activity_type}</span>
                      <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-700 dark:bg-orange-950 dark:text-orange-300">
                        {formatDate(activity.activity_date)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {getActivityDetails(activity)}
                    </p>
                    {activity.notes && (
                      <p className="mt-1 text-sm italic text-muted-foreground">{activity.notes}</p>
                    )}
                  </div>
                </div>
              </SwipeableItem>
            ))}
          </div>
        )}
      </section>

      {/* Add Activity Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-xl">
            <h3 className="mb-4 text-lg font-semibold">Log Activity</h3>

            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium text-muted-foreground">Date</label>
              <input
                type="date"
                value={newActivityDate}
                onChange={(e) => setNewActivityDate(e.target.value)}
                max={localDate}
                className="h-12 w-full min-w-0 appearance-none rounded-xl border border-border bg-background px-4 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium text-muted-foreground">Activity Type</label>
              <div className="grid grid-cols-2 gap-2">
                {activityTypes.map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => {
                      setNewActivityType(type.name);
                      setNewActivitySubtype("");
                      setNewActivityMatchType("");
                    }}
                    className={`rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                      newActivityType === type.name
                        ? "border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300"
                        : "border-border hover:bg-muted"
                    }`}
                  >
                    {type.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Golf subtypes */}
            {currentConfig.subtypes && (
              <div className="mb-4">
                <label className="mb-2 block text-sm font-medium text-muted-foreground">Type</label>
                <div className="flex gap-2">
                  {currentConfig.subtypes.map((subtype) => (
                    <button
                      key={subtype.value}
                      type="button"
                      onClick={() => setNewActivitySubtype(subtype.value)}
                      className={`flex-1 rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                        newActivitySubtype === subtype.value
                          ? "border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300"
                          : "border-border hover:bg-muted"
                      }`}
                    >
                      {subtype.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Badminton match types */}
            {currentConfig.matchTypes && (
              <div className="mb-4">
                <label className="mb-2 block text-sm font-medium text-muted-foreground">Match Type</label>
                <div className="flex gap-2">
                  {currentConfig.matchTypes.map((mt) => (
                    <button
                      key={mt.value}
                      type="button"
                      onClick={() => setNewActivityMatchType(mt.value)}
                      className={`flex-1 rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                        newActivityMatchType === mt.value
                          ? "border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300"
                          : "border-border hover:bg-muted"
                      }`}
                    >
                      {mt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Time field */}
            {showTimeField && (
              <div className="mb-4">
                <label className="mb-2 block text-sm font-medium text-muted-foreground">Duration (minutes)</label>
                <input
                  type="number"
                  value={newActivityDuration}
                  onChange={(e) => setNewActivityDuration(e.target.value)}
                  placeholder="60"
                  min="1"
                  inputMode="numeric"
                  className="h-12 w-full min-w-0 appearance-none rounded-xl border border-border bg-background px-4 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            )}

            {/* Holes field (Golf course) */}
            {showHolesField && (
              <div className="mb-4">
                <label className="mb-2 block text-sm font-medium text-muted-foreground">Number of Holes</label>
                <div className="flex gap-2">
                  {[9, 18].map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setNewActivityHoles(String(h))}
                      className={`flex-1 rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                        newActivityHoles === String(h)
                          ? "border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300"
                          : "border-border hover:bg-muted"
                      }`}
                    >
                      {h} holes
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Distance field (Hiking) */}
            {currentConfig.needsDistance && (
              <div className="mb-4">
                <label className="mb-2 block text-sm font-medium text-muted-foreground">Distance (miles)</label>
                <input
                  type="number"
                  value={newActivityDistance}
                  onChange={(e) => setNewActivityDistance(e.target.value)}
                  placeholder="0.0"
                  step="0.1"
                  min="0"
                  inputMode="decimal"
                  className="h-12 w-full min-w-0 appearance-none rounded-xl border border-border bg-background px-4 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            )}

            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium text-muted-foreground">Notes (optional)</label>
              <textarea
                value={newActivityNotes}
                onChange={(e) => setNewActivityNotes(e.target.value)}
                placeholder="How was it?"
                rows={2}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  resetForm();
                }}
                className="flex-1 rounded-xl border border-border py-3 font-medium hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={addActivity}
                disabled={!newActivityDate || !newActivityType || addingActivity}
                className="flex-1 rounded-xl bg-primary py-3 font-medium text-primary-foreground disabled:opacity-50"
              >
                {addingActivity ? "Saving..." : "Log Activity"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Activity Modal */}
      {editingActivity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-xl">
            <h3 className="mb-4 text-lg font-semibold">Edit Activity</h3>

            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium text-muted-foreground">Date</label>
              <input
                type="date"
                value={editingActivity.date}
                onChange={(e) => setEditingActivity({ ...editingActivity, date: e.target.value })}
                max={localDate}
                className="h-12 w-full min-w-0 appearance-none rounded-xl border border-border bg-background px-4 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium text-muted-foreground">Activity Type</label>
              <div className="grid grid-cols-2 gap-2">
                {activityTypes.map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => {
                      setEditingActivity({
                        ...editingActivity,
                        type: type.name,
                        subtype: "",
                        matchType: "",
                      });
                    }}
                    className={`rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                      editingActivity.type === type.name
                        ? "border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300"
                        : "border-border hover:bg-muted"
                    }`}
                  >
                    {type.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Golf subtypes */}
            {editConfig.subtypes && (
              <div className="mb-4">
                <label className="mb-2 block text-sm font-medium text-muted-foreground">Type</label>
                <div className="flex gap-2">
                  {editConfig.subtypes.map((subtype) => (
                    <button
                      key={subtype.value}
                      type="button"
                      onClick={() => setEditingActivity({ ...editingActivity, subtype: subtype.value })}
                      className={`flex-1 rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                        editingActivity.subtype === subtype.value
                          ? "border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300"
                          : "border-border hover:bg-muted"
                      }`}
                    >
                      {subtype.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Badminton match types */}
            {editConfig.matchTypes && (
              <div className="mb-4">
                <label className="mb-2 block text-sm font-medium text-muted-foreground">Match Type</label>
                <div className="flex gap-2">
                  {editConfig.matchTypes.map((mt) => (
                    <button
                      key={mt.value}
                      type="button"
                      onClick={() => setEditingActivity({ ...editingActivity, matchType: mt.value })}
                      className={`flex-1 rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                        editingActivity.matchType === mt.value
                          ? "border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300"
                          : "border-border hover:bg-muted"
                      }`}
                    >
                      {mt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Time field */}
            {editShowTimeField && (
              <div className="mb-4">
                <label className="mb-2 block text-sm font-medium text-muted-foreground">Duration (minutes)</label>
                <input
                  type="number"
                  value={editingActivity.duration}
                  onChange={(e) => setEditingActivity({ ...editingActivity, duration: e.target.value })}
                  placeholder="60"
                  min="1"
                  inputMode="numeric"
                  className="h-12 w-full min-w-0 appearance-none rounded-xl border border-border bg-background px-4 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            )}

            {/* Holes field (Golf course) */}
            {editShowHolesField && (
              <div className="mb-4">
                <label className="mb-2 block text-sm font-medium text-muted-foreground">Number of Holes</label>
                <div className="flex gap-2">
                  {[9, 18].map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setEditingActivity({ ...editingActivity, holes: String(h) })}
                      className={`flex-1 rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                        editingActivity.holes === String(h)
                          ? "border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300"
                          : "border-border hover:bg-muted"
                      }`}
                    >
                      {h} holes
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Distance field (Hiking) */}
            {editConfig.needsDistance && (
              <div className="mb-4">
                <label className="mb-2 block text-sm font-medium text-muted-foreground">Distance (miles)</label>
                <input
                  type="number"
                  value={editingActivity.distance}
                  onChange={(e) => setEditingActivity({ ...editingActivity, distance: e.target.value })}
                  placeholder="0.0"
                  step="0.1"
                  min="0"
                  inputMode="decimal"
                  className="h-12 w-full min-w-0 appearance-none rounded-xl border border-border bg-background px-4 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            )}

            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium text-muted-foreground">Notes (optional)</label>
              <textarea
                value={editingActivity.notes}
                onChange={(e) => setEditingActivity({ ...editingActivity, notes: e.target.value })}
                placeholder="How was it?"
                rows={2}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setEditingActivity(null)}
                className="flex-1 rounded-xl border border-border py-3 font-medium hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={updateActivity}
                disabled={!editingActivity.date || !editingActivity.type || saving}
                className="flex-1 rounded-xl bg-primary py-3 font-medium text-primary-foreground disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manage Types Modal */}
      {showManageTypes && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold">Manage Activity Types</h3>
              <button
                type="button"
                onClick={() => setShowManageTypes(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="mb-4 space-y-2">
              {activityTypes.map((type) => (
                <div
                  key={type.id}
                  className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3"
                >
                  <span className="font-medium">{type.name}</span>
                  <button
                    type="button"
                    onClick={() => setDeleteTypeId(type.id)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowAddTypeModal(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border py-3 text-sm font-medium text-muted-foreground hover:border-primary hover:text-primary"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
              Add Activity Type
            </button>
          </div>
        </div>
      )}

      {/* Add Type Modal */}
      {showAddTypeModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl">
            <h3 className="mb-4 text-lg font-semibold">Add Activity Type</h3>
            <input
              type="text"
              value={newTypeName}
              onChange={(e) => setNewTypeName(e.target.value)}
              placeholder="Activity name"
              autoFocus
              className="mb-4 h-12 w-full rounded-xl border border-border bg-background px-4 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
              onKeyDown={(e) => {
                if (e.key === "Enter" && newTypeName.trim()) addActivityType();
              }}
            />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowAddTypeModal(false);
                  setNewTypeName("");
                }}
                className="flex-1 rounded-xl border border-border py-3 font-medium hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={addActivityType}
                disabled={!newTypeName.trim() || addingType}
                className="flex-1 rounded-xl bg-primary py-3 font-medium text-primary-foreground disabled:opacity-50"
              >
                {addingType ? "Adding..." : "Add"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Activity Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl">
            <h3 className="mb-2 text-lg font-semibold">Delete Activity?</h3>
            <p className="mb-4 text-sm text-muted-foreground">This will permanently delete this activity.</p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setDeleteId(null)} className="flex-1 rounded-xl border border-border py-3 font-medium hover:bg-muted">Cancel</button>
              <button type="button" onClick={() => deleteActivity(deleteId)} className="flex-1 rounded-xl bg-red-500 py-3 font-medium text-white">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Type Modal */}
      {deleteTypeId && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl">
            <h3 className="mb-2 text-lg font-semibold">Delete Activity Type?</h3>
            <p className="mb-4 text-sm text-muted-foreground">This will remove this activity type from your list.</p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setDeleteTypeId(null)} className="flex-1 rounded-xl border border-border py-3 font-medium hover:bg-muted">Cancel</button>
              <button type="button" onClick={() => deleteActivityType(deleteTypeId)} disabled={deletingType} className="flex-1 rounded-xl bg-red-500 py-3 font-medium text-white disabled:opacity-50">
                {deletingType ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
