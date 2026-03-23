"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useLocalDate, getWeekStartDate } from "@/hooks/useLocalDate";
import type { Activity, ActivityType } from "@/lib/supabase/types";
import { useToast } from "@/components/ui/Toast";
import { getHumanError } from "@/lib/errors";
import { DEFAULT_ACTIVITY_TYPES } from "@/lib/constants/activityConfigs";
import { ACTIVITY_ICON_MAP } from "@/lib/constants/activityIcons";

export type FilterPeriod = "week" | "month" | "year";
export type SortBy = "date" | "recently_added";

export function useActivityCrud() {
  const { user } = useAuth();
  const localDate = useLocalDate();
  const { showToast } = useToast();

  const [activities, setActivities] = useState<Activity[]>([]);
  const [activityTypes, setActivityTypes] = useState<ActivityType[]>([]);
  const [filter, setFilter] = useState<FilterPeriod>("month");
  const [sortBy, setSortBy] = useState<SortBy>("date");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Undo-delete state
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());
  const pendingDeleteRef = useRef<{ id: string; timeout: ReturnType<typeof setTimeout> } | null>(null);

  // --- Date range ---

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

  // --- Fetch ---

  const fetchActivityTypes = useCallback(async () => {
    if (!user) return;

    try {
      const { data, error: fetchError } = await supabase
        .from("activity_types")
        .select("*")
        .eq("user_id", user.id)
        .order("sort_order", { ascending: true });

      if (fetchError) throw fetchError;

      if (!data || data.length === 0) {
        const defaultTypes = DEFAULT_ACTIVITY_TYPES.map((name, index) => ({
          user_id: user.id,
          name,
          icon: ACTIVITY_ICON_MAP[name] || "⭐",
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
      setError(getHumanError(err));
    }
  }, [user, getDateRange]);

  // --- Init ---

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await fetchActivityTypes();
      await fetchActivities();
      setLoading(false);
    };
    init();
  }, [fetchActivityTypes, fetchActivities]);

  // --- Derived data ---

  const filteredActivities = useMemo(() => {
    let result = activities.filter((a) => !hiddenIds.has(a.id));

    if (categoryFilter !== "all") {
      result = result.filter((a) => a.activity_type === categoryFilter);
    }

    if (sortBy === "date") {
      result.sort((a, b) => new Date(b.activity_date).getTime() - new Date(a.activity_date).getTime());
    } else {
      result.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }

    return result;
  }, [activities, categoryFilter, sortBy, hiddenIds]);

  const activityCount = filteredActivities.length;

  const totalMinutes = useMemo(() => {
    return filteredActivities.reduce((sum, a) => sum + (a.duration_minutes || 0), 0);
  }, [filteredActivities]);

  const availableCategories = useMemo(() => {
    const types = new Set(activities.map((a) => a.activity_type));
    return Array.from(types).sort();
  }, [activities]);

  // --- CRUD handlers ---

  const addActivity = useCallback(async (values: {
    date: string;
    type: string;
    subtype: string;
    matchType: string;
    duration: string;
    distance: string;
    holes: string;
    notes: string;
  }) => {
    if (!user || !values.date || !values.type) return;

    const activityTypeRecord = activityTypes.find((t) => t.name === values.type);

    const { data, error: insertError } = await supabase
      .from("activities")
      .insert({
        user_id: user.id,
        activity_date: values.date,
        activity_type: values.type,
        activity_type_id: activityTypeRecord?.id || null,
        subtype: values.subtype || (values.matchType || null),
        duration_minutes: values.duration ? parseInt(values.duration) : null,
        distance_miles: values.distance ? parseFloat(values.distance) : null,
        holes: values.holes ? parseInt(values.holes) : null,
        notes: values.notes.trim() || null,
      })
      .select()
      .single();

    if (insertError) throw insertError;

    setActivities((prev) =>
      [data, ...prev].sort(
        (a, b) => new Date(b.activity_date).getTime() - new Date(a.activity_date).getTime()
      )
    );
    showToast("Activity logged");
  }, [user, activityTypes, showToast]);

  const updateActivity = useCallback(async (values: {
    id: string;
    date: string;
    type: string;
    subtype: string;
    matchType: string;
    duration: string;
    distance: string;
    holes: string;
    notes: string;
  }) => {
    if (!user) return;

    const activityTypeRecord = activityTypes.find((t) => t.name === values.type);
    const subtypeValue = values.subtype || values.matchType || null;

    const { data, error: updateError } = await supabase
      .from("activities")
      .update({
        activity_date: values.date,
        activity_type: values.type,
        activity_type_id: activityTypeRecord?.id || null,
        subtype: subtypeValue,
        duration_minutes: values.duration ? parseInt(values.duration) : null,
        distance_miles: values.distance ? parseFloat(values.distance) : null,
        holes: values.holes ? parseInt(values.holes) : null,
        notes: values.notes.trim() || null,
      })
      .eq("id", values.id)
      .eq("user_id", user.id)
      .select()
      .single();

    if (updateError) throw updateError;

    setActivities((prev) =>
      prev.map((a) => (a.id === values.id ? data : a))
    );
  }, [user, activityTypes]);

  const deleteActivity = useCallback((id: string) => {
    if (!user) return;

    if (pendingDeleteRef.current) {
      clearTimeout(pendingDeleteRef.current.timeout);
      const prevId = pendingDeleteRef.current.id;
      supabase.from("activities").delete().eq("id", prevId).eq("user_id", user.id);
    }

    setHiddenIds((prev) => new Set(prev).add(id));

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
        setError(getHumanError(err));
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

  const addActivityType = useCallback(async (name: string) => {
    if (!user || !name.trim()) return;

    const { data, error: insertError } = await supabase
      .from("activity_types")
      .insert({
        user_id: user.id,
        name: name.trim(),
        sort_order: activityTypes.length,
      })
      .select()
      .single();

    if (insertError) throw insertError;

    setActivityTypes((prev) => [...prev, data]);
  }, [user, activityTypes.length]);

  const deleteActivityType = useCallback(async (id: string) => {
    if (!user) return;

    const { error: deleteError } = await supabase
      .from("activity_types")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (deleteError) throw deleteError;

    setActivityTypes((prev) => prev.filter((t) => t.id !== id));
  }, [user]);

  return {
    // State
    activities,
    activityTypes,
    filteredActivities,
    loading,
    error,
    setError,
    localDate,

    // Filter state
    filter,
    setFilter,
    sortBy,
    setSortBy,
    categoryFilter,
    setCategoryFilter,

    // Derived
    activityCount,
    totalMinutes,
    availableCategories,

    // CRUD
    addActivity,
    updateActivity,
    deleteActivity,
    addActivityType,
    deleteActivityType,
  };
}
