"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import {
  useLocalDate,
  getWeekStartDate,
  getDaysLeftInYear,
} from "@/hooks/useLocalDate";
import { useProgressCalendar, useProgressGoals } from "@/hooks/useData";
import type { Exercise, Goal, FitnessGoal } from "@/lib/supabase/types";
import { ProgressSkeleton } from "@/components/Skeleton";
import { DayPicker, formatScheduledDays } from "@/components/DayPicker";

type TabView = "calendar" | "goals";
type GoalsView = "list" | "gym" | "run" | "rep" | "rep-detail";
type CalendarViewMode = "day" | "week" | "month";

type ExerciseProgress = Exercise & {
  weekReps: number;
  monthReps: number;
  yearReps: number;
  goal: Goal | null;
  dailyGoal: number;
  weeklyTarget: number;
};

type DayActivities = {
  reps: number;
  gym: boolean;
  run: { count: number; miles: number };
  activity: number;
};

type CalendarData = Record<string, DayActivities>;

type SelectedDayData = {
  date: string;
  formattedDate: string;
  activities: DayActivities;
};

type AllTimeStats = {
  totalReps: number;
  totalGymSessions: number;
  totalMiles: number;
  totalActivities: number;
  totalRuns: number;
  activeDays: number;
  currentStreak: number;
  bestStreak: number;
  startDate: string | null;
};

export default function ProgressPage() {
  const { user } = useAuth();
  const localDate = useLocalDate();
  const currentYear = new Date().getFullYear();
  const [currentMonth, setCurrentMonth] = useState(() => {
    const [y, m] = localDate.split("-").map(Number);
    return { year: y, month: m };
  });

  const [activeTab, setActiveTab] = useState<TabView>("calendar");
  const [goalsView, setGoalsView] = useState<GoalsView>("list");
  const [calendarViewMode, setCalendarViewMode] = useState<CalendarViewMode>("month");
  const [selectedDate, setSelectedDate] = useState(localDate);
  const [exercises, setExercises] = useState<ExerciseProgress[]>([]);
  const [calendarData, setCalendarData] = useState<CalendarData>({});
  const [monthStats, setMonthStats] = useState({
    gymSessions: 0,
    totalMiles: 0,
    activities: 0,
    totalReps: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<SelectedDayData | null>(null);

  // Goals tab state
  const [fitnessGoals, setFitnessGoals] = useState<FitnessGoal[]>([]);
  const [yearlyGymDays, setYearlyGymDays] = useState(0);
  const [yearlyRunDays, setYearlyRunDays] = useState(0);
  const [monthlyGymDays, setMonthlyGymDays] = useState(0);
  const [monthlyRunDays, setMonthlyRunDays] = useState(0);
  const [weeklyGymDays, setWeeklyGymDays] = useState(0);
  const [weeklyRunDays, setWeeklyRunDays] = useState(0);

  // Add/Edit goal modal state (gym/run)
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [editingGoalType, setEditingGoalType] = useState<"gym" | "run">("gym");
  const [editingGoalPeriod, setEditingGoalPeriod] = useState<
    "weekly" | "monthly" | "yearly"
  >("weekly");
  const [editingGoalValue, setEditingGoalValue] = useState("");
  const [savingGoal, setSavingGoal] = useState(false);

  // Scheduled days state (for day picker UI)
  const [editingScheduledDays, setEditingScheduledDays] = useState<number[]>([]);
  const [editingAnnualTarget, setEditingAnnualTarget] = useState<string>("");
  const [goalSaveError, setGoalSaveError] = useState<string | null>(null);

  // Rep goal modal state
  const [showRepGoalModal, setShowRepGoalModal] = useState(false);
  const [editingExercise, setEditingExercise] = useState<ExerciseProgress | null>(null);
  const [repGoalValue, setRepGoalValue] = useState("");
  const [savingRepGoal, setSavingRepGoal] = useState(false);

  // Rep goal detail view state
  const [selectedRepExercise, setSelectedRepExercise] = useState<ExerciseProgress | null>(null);
  const [editingRepPeriod, setEditingRepPeriod] = useState<"weekly" | "monthly" | "yearly">("yearly");

  // All-time stats
  const [allTimeStats, setAllTimeStats] = useState<AllTimeStats | null>(null);

  // SWR hooks for instant loading
  const {
    calendarData: swrCalendarData,
    monthStats: swrMonthStats,
    isLoading: calendarLoading,
  } = useProgressCalendar(currentMonth.year, currentMonth.month);

  const {
    data: goalsData,
    isLoading: goalsLoading,
  } = useProgressGoals();

  // Sync SWR data to local state for compatibility
  useEffect(() => {
    if (swrCalendarData && Object.keys(swrCalendarData).length > 0) {
      setCalendarData(swrCalendarData);
      setMonthStats(swrMonthStats);
    }
  }, [swrCalendarData, swrMonthStats]);

  useEffect(() => {
    if (goalsData) {
      setExercises(goalsData.exercises);
      setFitnessGoals(goalsData.fitnessGoals);
      setWeeklyGymDays(goalsData.weeklyGymDays);
      setMonthlyGymDays(goalsData.monthlyGymDays);
      setYearlyGymDays(goalsData.yearlyGymDays);
      setWeeklyRunDays(goalsData.weeklyRunDays);
      setMonthlyRunDays(goalsData.monthlyRunDays);
      setYearlyRunDays(goalsData.yearlyRunDays);
    }
  }, [goalsData]);

  // Reset scheduled days and annual target when entering gym or run view
  useEffect(() => {
    if (goalsView === "gym" || goalsView === "run") {
      const goal = fitnessGoals.find((g) => g.goal_type === goalsView);
      setEditingScheduledDays(goal?.scheduled_days || []);
      setEditingAnnualTarget(goal?.annual_target ? String(goal.annual_target) : "");
    }
  }, [goalsView, fitnessGoals]);

  const fetchData = useCallback(async () => {
    if (!user) return;

    try {
      const { data: exercisesData, error: exercisesError } = await supabase
        .from("exercises")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true });

      if (exercisesError) throw exercisesError;

      const { data: goalsData, error: goalsError } = await supabase
        .from("goals")
        .select("*")
        .eq("user_id", user.id)
        .eq("year", currentYear);

      if (goalsError) throw goalsError;

      const goalMap = new Map<string, Goal>();
      goalsData?.forEach((goal) => {
        goalMap.set(goal.exercise_id, goal);
      });

      const weekStart = getWeekStartDate(localDate);
      const [year, month] = localDate.split("-").map(Number);
      const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;

      const [weekResult, monthResult, yearResult] = await Promise.all([
        supabase
          .from("daily_totals")
          .select("exercise_id, reps")
          .eq("user_id", user.id)
          .gte("log_date", weekStart)
          .lte("log_date", localDate),
        supabase
          .from("daily_totals")
          .select("exercise_id, reps")
          .eq("user_id", user.id)
          .gte("log_date", monthStart)
          .lte("log_date", localDate),
        supabase
          .from("daily_totals")
          .select("exercise_id, reps")
          .eq("user_id", user.id)
          .gte("log_date", `${currentYear}-01-01`)
          .lte("log_date", `${currentYear}-12-31`),
      ]);

      if (weekResult.error) throw weekResult.error;
      if (monthResult.error) throw monthResult.error;
      if (yearResult.error) throw yearResult.error;

      const weekRepsMap = new Map<string, number>();
      weekResult.data?.forEach((row) => {
        weekRepsMap.set(
          row.exercise_id,
          (weekRepsMap.get(row.exercise_id) || 0) + row.reps
        );
      });

      const monthRepsMap = new Map<string, number>();
      monthResult.data?.forEach((row) => {
        monthRepsMap.set(
          row.exercise_id,
          (monthRepsMap.get(row.exercise_id) || 0) + row.reps
        );
      });

      const yearRepsMap = new Map<string, number>();
      yearResult.data?.forEach((row) => {
        yearRepsMap.set(
          row.exercise_id,
          (yearRepsMap.get(row.exercise_id) || 0) + row.reps
        );
      });

      const daysLeft = getDaysLeftInYear(localDate);
      const progressData: ExerciseProgress[] = (exercisesData || []).map(
        (exercise) => {
          const goal = goalMap.get(exercise.id) || null;
          const yearReps = yearRepsMap.get(exercise.id) || 0;
          const monthReps = monthRepsMap.get(exercise.id) || 0;
          const weekReps = weekRepsMap.get(exercise.id) || 0;

          let dailyGoal = 0;
          if (goal) {
            const remaining = Math.max(0, goal.goal_reps - yearReps);
            dailyGoal =
              daysLeft > 0 ? Math.ceil(remaining / daysLeft) : remaining;
          }

          const weeklyTarget = dailyGoal * 7;

          return {
            ...exercise,
            weekReps,
            monthReps,
            yearReps,
            goal,
            dailyGoal,
            weeklyTarget,
          };
        }
      );

      setExercises(progressData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load progress");
    }
  }, [user, localDate, currentYear]);

  const fetchCalendarData = useCallback(async () => {
    if (!user) return;

    const monthStart = `${currentMonth.year}-${String(
      currentMonth.month
    ).padStart(2, "0")}-01`;
    const lastDay = new Date(
      currentMonth.year,
      currentMonth.month,
      0
    ).getDate();
    const monthEnd = `${currentMonth.year}-${String(
      currentMonth.month
    ).padStart(2, "0")}-${lastDay}`;

    try {
      const [repsRes, gymRes, runsRes, activitiesRes] = await Promise.all([
        supabase
          .from("daily_totals")
          .select("log_date, reps")
          .eq("user_id", user.id)
          .gte("log_date", monthStart)
          .lte("log_date", monthEnd),
        supabase
          .from("gym_sessions")
          .select("session_date")
          .eq("user_id", user.id)
          .gte("session_date", monthStart)
          .lte("session_date", monthEnd),
        supabase
          .from("runs")
          .select("run_date, distance_miles")
          .eq("user_id", user.id)
          .gte("run_date", monthStart)
          .lte("run_date", monthEnd),
        supabase
          .from("activities")
          .select("activity_date")
          .eq("user_id", user.id)
          .gte("activity_date", monthStart)
          .lte("activity_date", monthEnd),
      ]);

      const data: CalendarData = {};

      repsRes.data?.forEach((row) => {
        if (!data[row.log_date])
          data[row.log_date] = {
            reps: 0,
            gym: false,
            run: { count: 0, miles: 0 },
            activity: 0,
          };
        data[row.log_date].reps += row.reps;
      });

      gymRes.data?.forEach((row) => {
        if (!data[row.session_date])
          data[row.session_date] = {
            reps: 0,
            gym: false,
            run: { count: 0, miles: 0 },
            activity: 0,
          };
        data[row.session_date].gym = true;
      });

      runsRes.data?.forEach((row) => {
        if (!data[row.run_date])
          data[row.run_date] = {
            reps: 0,
            gym: false,
            run: { count: 0, miles: 0 },
            activity: 0,
          };
        data[row.run_date].run.count += 1;
        data[row.run_date].run.miles += Number(row.distance_miles);
      });

      activitiesRes.data?.forEach((row) => {
        if (!data[row.activity_date])
          data[row.activity_date] = {
            reps: 0,
            gym: false,
            run: { count: 0, miles: 0 },
            activity: 0,
          };
        data[row.activity_date].activity += 1;
      });

      setCalendarData(data);

      const totalReps = repsRes.data?.reduce((sum, r) => sum + r.reps, 0) || 0;
      const gymSessions = gymRes.data?.length || 0;
      const totalMiles =
        runsRes.data?.reduce((sum, r) => sum + Number(r.distance_miles), 0) ||
        0;
      const activities = activitiesRes.data?.length || 0;

      setMonthStats({ totalReps, gymSessions, totalMiles, activities });
    } catch (err) {
      console.error("Failed to fetch calendar data:", err);
    }
  }, [user, currentMonth]);

  const fetchGoalsData = useCallback(async () => {
    if (!user) return;

    try {
      // Fetch fitness goals
      const { data: goalsData, error: goalsError } = await supabase
        .from("fitness_goals")
        .select("*")
        .eq("user_id", user.id)
        .eq("year", currentYear);

      if (goalsError) throw goalsError;
      setFitnessGoals(goalsData || []);

      // Calculate current stats
      const yearStart = `${currentYear}-01-01`;
      const yearEnd = `${currentYear}-12-31`;
      const weekStart = getWeekStartDate(localDate);
      const [yearNum, monthNum] = localDate.split("-").map(Number);
      const monthStart = `${yearNum}-${String(monthNum).padStart(2, "0")}-01`;
      const lastDayOfMonth = new Date(yearNum, monthNum, 0).getDate();
      const monthEnd = `${yearNum}-${String(monthNum).padStart(
        2,
        "0"
      )}-${lastDayOfMonth}`;

      // Fetch gym sessions for year, month, week
      const [yearlyGym, monthlyGym, weeklyGym] = await Promise.all([
        supabase
          .from("gym_sessions")
          .select("session_date")
          .eq("user_id", user.id)
          .gte("session_date", yearStart)
          .lte("session_date", yearEnd),
        supabase
          .from("gym_sessions")
          .select("session_date")
          .eq("user_id", user.id)
          .gte("session_date", monthStart)
          .lte("session_date", monthEnd),
        supabase
          .from("gym_sessions")
          .select("session_date")
          .eq("user_id", user.id)
          .gte("session_date", weekStart)
          .lte("session_date", localDate),
      ]);

      // Count unique days for gym
      const yearlyGymUnique = new Set(
        yearlyGym.data?.map((g) => g.session_date) || []
      ).size;
      const monthlyGymUnique = new Set(
        monthlyGym.data?.map((g) => g.session_date) || []
      ).size;
      const weeklyGymUnique = new Set(
        weeklyGym.data?.map((g) => g.session_date) || []
      ).size;

      setYearlyGymDays(yearlyGymUnique);
      setMonthlyGymDays(monthlyGymUnique);
      setWeeklyGymDays(weeklyGymUnique);

      // Fetch runs for year, month, week
      const [yearlyRuns, monthlyRuns, weeklyRuns] = await Promise.all([
        supabase
          .from("runs")
          .select("run_date")
          .eq("user_id", user.id)
          .gte("run_date", yearStart)
          .lte("run_date", yearEnd),
        supabase
          .from("runs")
          .select("run_date")
          .eq("user_id", user.id)
          .gte("run_date", monthStart)
          .lte("run_date", monthEnd),
        supabase
          .from("runs")
          .select("run_date")
          .eq("user_id", user.id)
          .gte("run_date", weekStart)
          .lte("run_date", localDate),
      ]);

      // Count unique days for runs
      const yearlyRunUnique = new Set(
        yearlyRuns.data?.map((r) => r.run_date) || []
      ).size;
      const monthlyRunUnique = new Set(
        monthlyRuns.data?.map((r) => r.run_date) || []
      ).size;
      const weeklyRunUnique = new Set(
        weeklyRuns.data?.map((r) => r.run_date) || []
      ).size;

      setYearlyRunDays(yearlyRunUnique);
      setMonthlyRunDays(monthlyRunUnique);
      setWeeklyRunDays(weeklyRunUnique);
    } catch (err) {
      console.error("Failed to fetch goals data:", err);
    }
  }, [user, currentYear, localDate]);

  const fetchAllTimeStats = useCallback(async () => {
    if (!user) return;

    try {
      // Fetch all data in parallel
      const [repsRes, gymRes, runsRes, activitiesRes] = await Promise.all([
        supabase
          .from("daily_totals")
          .select("log_date, reps")
          .eq("user_id", user.id),
        supabase
          .from("gym_sessions")
          .select("session_date")
          .eq("user_id", user.id),
        supabase
          .from("runs")
          .select("run_date, distance_miles")
          .eq("user_id", user.id),
        supabase
          .from("activities")
          .select("activity_date")
          .eq("user_id", user.id),
      ]);

      // Calculate totals
      const totalReps = repsRes.data?.reduce((sum, r) => sum + r.reps, 0) || 0;
      const totalGymSessions = gymRes.data?.length || 0;
      const totalMiles = runsRes.data?.reduce((sum, r) => sum + Number(r.distance_miles), 0) || 0;
      const totalActivities = activitiesRes.data?.length || 0;
      const totalRuns = runsRes.data?.length || 0;

      // Calculate active days (days with any activity)
      const activeDaysSet = new Set<string>();
      repsRes.data?.forEach((r) => { if (r.reps > 0) activeDaysSet.add(r.log_date); });
      gymRes.data?.forEach((r) => activeDaysSet.add(r.session_date));
      runsRes.data?.forEach((r) => activeDaysSet.add(r.run_date));
      activitiesRes.data?.forEach((r) => activeDaysSet.add(r.activity_date));
      const activeDays = activeDaysSet.size;

      // Calculate streaks
      const sortedDates = Array.from(activeDaysSet).sort();
      let currentStreak = 0;
      let bestStreak = 0;
      let tempStreak = 0;

      // Check if today is in the active days
      const today = localDate;
      const yesterday = (() => {
        const [y, m, d] = today.split("-").map(Number);
        const date = new Date(y, m - 1, d);
        date.setDate(date.getDate() - 1);
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      })();

      // Calculate best streak
      for (let i = 0; i < sortedDates.length; i++) {
        if (i === 0) {
          tempStreak = 1;
        } else {
          const prevDate = new Date(sortedDates[i - 1]);
          const currDate = new Date(sortedDates[i]);
          const diffDays = Math.floor((currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));

          if (diffDays === 1) {
            tempStreak++;
          } else {
            tempStreak = 1;
          }
        }
        bestStreak = Math.max(bestStreak, tempStreak);
      }

      // Calculate current streak (must include today or yesterday)
      if (activeDaysSet.has(today) || activeDaysSet.has(yesterday)) {
        currentStreak = 1;
        let checkDate = activeDaysSet.has(today) ? today : yesterday;

        while (true) {
          const [y, m, d] = checkDate.split("-").map(Number);
          const date = new Date(y, m - 1, d);
          date.setDate(date.getDate() - 1);
          const prevDateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

          if (activeDaysSet.has(prevDateStr)) {
            currentStreak++;
            checkDate = prevDateStr;
          } else {
            break;
          }
        }
      }

      setAllTimeStats({
        totalReps,
        totalGymSessions,
        totalMiles,
        totalActivities,
        totalRuns,
        activeDays,
        currentStreak,
        bestStreak,
        startDate: sortedDates.length > 0 ? sortedDates[0] : null,
      });
    } catch (err) {
      console.error("Failed to fetch all-time stats:", err);
    }
  }, [user, localDate]);

  const saveGoal = async () => {
    if (!user || !editingGoalValue) return;

    setSavingGoal(true);
    try {
      const targetDays = parseInt(editingGoalValue);
      if (isNaN(targetDays) || targetDays < 1) {
        throw new Error("Invalid target days");
      }

      // Delete any existing goals for this type (we only allow one goal per type)
      const existingGoals = fitnessGoals.filter(
        (g) => g.goal_type === editingGoalType && g.year === currentYear
      );

      if (existingGoals.length > 0) {
        const { error: deleteError } = await supabase
          .from("fitness_goals")
          .delete()
          .eq("user_id", user.id)
          .eq("goal_type", editingGoalType)
          .eq("year", currentYear);

        if (deleteError) throw deleteError;
      }

      // Insert the new goal
      const { data, error: insertError } = await supabase
        .from("fitness_goals")
        .insert({
          user_id: user.id,
          goal_type: editingGoalType,
          period: editingGoalPeriod,
          target_days: targetDays,
          year: currentYear,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      // Update local state - remove old goals for this type and add new one
      setFitnessGoals((prev) => [
        ...prev.filter(
          (g) => !(g.goal_type === editingGoalType && g.year === currentYear)
        ),
        data,
      ]);

      setShowGoalModal(false);
      setEditingGoalValue("");
    } catch (err) {
      console.error("Failed to save goal:", err);
    }
    setSavingGoal(false);
  };

  const deleteFitnessGoal = async (type: "gym" | "run") => {
    if (!user) return;

    const goal = fitnessGoals.find((g) => g.goal_type === type && g.year === currentYear);
    if (!goal) return;

    try {
      const { error } = await supabase
        .from("fitness_goals")
        .delete()
        .eq("id", goal.id)
        .eq("user_id", user.id);

      if (error) throw error;

      setFitnessGoals((prev) =>
        prev.filter((g) => !(g.goal_type === type && g.year === currentYear))
      );
    } catch (err) {
      console.error("Failed to delete goal:", err);
    }
  };

  const openRepGoalModal = (exercise: ExerciseProgress, period: "weekly" | "monthly" | "yearly" = "yearly") => {
    setEditingExercise(exercise);
    setEditingRepPeriod(period);

    // Convert yearly goal to the selected period for display
    if (exercise.goal?.goal_reps) {
      const yearlyGoal = exercise.goal.goal_reps;
      if (period === "weekly") {
        setRepGoalValue(Math.round(yearlyGoal / 52).toString());
      } else if (period === "monthly") {
        setRepGoalValue(Math.round(yearlyGoal / 12).toString());
      } else {
        setRepGoalValue(yearlyGoal.toString());
      }
    } else {
      setRepGoalValue("");
    }
    setShowRepGoalModal(true);
  };

  const saveRepGoal = async () => {
    if (!user || !editingExercise || !repGoalValue) return;

    setSavingRepGoal(true);
    try {
      const enteredValue = parseInt(repGoalValue);
      if (isNaN(enteredValue) || enteredValue < 1) {
        throw new Error("Invalid goal value");
      }

      // Convert to yearly goal based on period
      let goalReps = enteredValue;
      if (editingRepPeriod === "weekly") {
        goalReps = enteredValue * 52;
      } else if (editingRepPeriod === "monthly") {
        goalReps = enteredValue * 12;
      }

      const { error: upsertError } = await supabase.from("goals").upsert(
        {
          user_id: user.id,
          exercise_id: editingExercise.id,
          year: currentYear,
          goal_reps: goalReps,
        },
        { onConflict: "user_id,exercise_id,year" }
      );

      if (upsertError) throw upsertError;

      // Update local state
      const updatedGoal = {
        id: editingExercise.goal?.id || "",
        user_id: user.id,
        exercise_id: editingExercise.id,
        year: currentYear,
        goal_reps: goalReps,
        created_at: editingExercise.goal?.created_at || new Date().toISOString(),
      };

      setExercises((prev) =>
        prev.map((e) =>
          e.id === editingExercise.id
            ? { ...e, goal: updatedGoal }
            : e
        )
      );

      // Also update selected exercise if viewing detail
      if (selectedRepExercise?.id === editingExercise.id) {
        setSelectedRepExercise((prev) => prev ? { ...prev, goal: updatedGoal } : null);
      }

      setShowRepGoalModal(false);
      setEditingExercise(null);
      setRepGoalValue("");
    } catch (err) {
      console.error("Failed to save rep goal:", err);
    }
    setSavingRepGoal(false);
  };

  const deleteRepGoal = async (exerciseId: string) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from("goals")
        .delete()
        .eq("user_id", user.id)
        .eq("exercise_id", exerciseId)
        .eq("year", currentYear);

      if (error) throw error;

      // Update local state
      setExercises((prev) =>
        prev.map((e) =>
          e.id === exerciseId ? { ...e, goal: null, dailyGoal: 0, weeklyTarget: 0 } : e
        )
      );

      // Also update selected exercise if viewing detail
      if (selectedRepExercise?.id === exerciseId) {
        setSelectedRepExercise((prev) =>
          prev ? { ...prev, goal: null, dailyGoal: 0, weeklyTarget: 0 } : null
        );
      }
    } catch (err) {
      console.error("Failed to delete rep goal:", err);
    }
  };

  const openGoalModal = (
    type: "gym" | "run",
    period: "weekly" | "monthly" | "yearly"
  ) => {
    setEditingGoalType(type);
    setEditingGoalPeriod(period);
    const existingGoal = fitnessGoals.find(
      (g) => g.goal_type === type && g.period === period
    );
    setEditingGoalValue(existingGoal ? String(existingGoal.target_days) : "");
    setShowGoalModal(true);
  };

  const getCurrentValue = (
    type: "gym" | "run",
    period: "weekly" | "monthly" | "yearly"
  ) => {
    if (type === "gym") {
      if (period === "yearly") return yearlyGymDays;
      if (period === "monthly") return monthlyGymDays;
      return weeklyGymDays;
    } else {
      if (period === "yearly") return yearlyRunDays;
      if (period === "monthly") return monthlyRunDays;
      return weeklyRunDays;
    }
  };

  // Calculate remaining time in year for goal projections
  const getRemainingWeeksInYear = () => {
    const today = new Date();
    const endOfYear = new Date(currentYear, 11, 31);
    const diffTime = endOfYear.getTime() - today.getTime();
    const diffWeeks = Math.ceil(diffTime / (1000 * 60 * 60 * 24 * 7));
    return Math.max(1, diffWeeks);
  };

  const getRemainingMonthsInYear = () => {
    const today = new Date();
    return Math.max(1, 12 - today.getMonth());
  };

  // Calculate projected values based on one goal
  const calculateProjections = (
    value: number,
    period: "weekly" | "monthly" | "yearly"
  ) => {
    const remainingWeeks = getRemainingWeeksInYear();
    const remainingMonths = getRemainingMonthsInYear();

    if (period === "weekly") {
      return {
        weekly: value,
        monthly: Math.round(value * 4.33),
        yearly: value * remainingWeeks,
      };
    } else if (period === "monthly") {
      return {
        weekly: Math.round(value / 4.33),
        monthly: value,
        yearly: value * remainingMonths,
      };
    } else {
      return {
        weekly: Math.round(value / 52),
        monthly: Math.round(value / 12),
        yearly: value,
      };
    }
  };

  // Get the active goal for a type (only one should be set)
  const getActiveGoal = (type: "gym" | "run") => {
    const goals = fitnessGoals.filter((g) => g.goal_type === type);
    // Return the first one found (prioritize weekly > monthly > yearly)
    return (
      goals.find((g) => g.period === "weekly") ||
      goals.find((g) => g.period === "monthly") ||
      goals.find((g) => g.period === "yearly") ||
      null
    );
  };

  // Only fetch allTimeStats manually - calendar and goals use SWR hooks
  useEffect(() => {
    fetchAllTimeStats();
  }, [fetchAllTimeStats]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(currentMonth.year, currentMonth.month - 1, 1);
    const lastDay = new Date(currentMonth.year, currentMonth.month, 0);
    const daysInMonth = lastDay.getDate();
    const startDayOfWeek = firstDay.getDay();

    const days: (number | null)[] = [];
    for (let i = 0; i < startDayOfWeek; i++) {
      days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i);
    }
    return days;
  }, [currentMonth]);

  const monthName = useMemo(() => {
    return new Date(
      currentMonth.year,
      currentMonth.month - 1
    ).toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });
  }, [currentMonth]);

  const prevMonth = () => {
    setCurrentMonth((prev) => {
      if (prev.month === 1) return { year: prev.year - 1, month: 12 };
      return { ...prev, month: prev.month - 1 };
    });
  };

  const nextMonth = () => {
    setCurrentMonth((prev) => {
      if (prev.month === 12) return { year: prev.year + 1, month: 1 };
      return { ...prev, month: prev.month + 1 };
    });
  };

  // Day navigation
  const prevDay = () => {
    const [y, m, d] = selectedDate.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    date.setDate(date.getDate() - 1);
    const newDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    setSelectedDate(newDate);
    // Update month if needed
    if (date.getMonth() + 1 !== currentMonth.month || date.getFullYear() !== currentMonth.year) {
      setCurrentMonth({ year: date.getFullYear(), month: date.getMonth() + 1 });
    }
  };

  const nextDay = () => {
    const [y, m, d] = selectedDate.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    date.setDate(date.getDate() + 1);
    const newDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    setSelectedDate(newDate);
    // Update month if needed
    if (date.getMonth() + 1 !== currentMonth.month || date.getFullYear() !== currentMonth.year) {
      setCurrentMonth({ year: date.getFullYear(), month: date.getMonth() + 1 });
    }
  };

  // Week navigation
  const getWeekDates = (dateStr: string) => {
    const [y, m, d] = dateStr.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    const dayOfWeek = date.getDay();
    const weekStart = new Date(date);
    weekStart.setDate(date.getDate() - dayOfWeek);

    const dates: string[] = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(weekStart);
      day.setDate(weekStart.getDate() + i);
      dates.push(`${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`);
    }
    return dates;
  };

  const prevWeek = () => {
    const [y, m, d] = selectedDate.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    date.setDate(date.getDate() - 7);
    const newDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    setSelectedDate(newDate);
    // Update month if needed
    if (date.getMonth() + 1 !== currentMonth.month || date.getFullYear() !== currentMonth.year) {
      setCurrentMonth({ year: date.getFullYear(), month: date.getMonth() + 1 });
    }
  };

  const nextWeek = () => {
    const [y, m, d] = selectedDate.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    date.setDate(date.getDate() + 7);
    const newDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    setSelectedDate(newDate);
    // Update month if needed
    if (date.getMonth() + 1 !== currentMonth.month || date.getFullYear() !== currentMonth.year) {
      setCurrentMonth({ year: date.getFullYear(), month: date.getMonth() + 1 });
    }
  };

  const goToToday = () => {
    setSelectedDate(localDate);
    const [y, m] = localDate.split("-").map(Number);
    setCurrentMonth({ year: y, month: m });
  };

  const formatDayDate = (dateStr: string) => {
    const [year, month, day] = dateStr.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatWeekRange = (dateStr: string) => {
    const weekDates = getWeekDates(dateStr);
    const start = new Date(weekDates[0].split("-").map(Number).join("-"));
    const end = new Date(weekDates[6].split("-").map(Number).join("-"));
    const [sy, sm, sd] = weekDates[0].split("-").map(Number);
    const [ey, em, ed] = weekDates[6].split("-").map(Number);
    const startDate = new Date(sy, sm - 1, sd);
    const endDate = new Date(ey, em - 1, ed);

    if (startDate.getMonth() === endDate.getMonth()) {
      return `${startDate.toLocaleDateString("en-US", { month: "short" })} ${sd} - ${ed}, ${startDate.getFullYear()}`;
    }
    return `${startDate.toLocaleDateString("en-US", { month: "short" })} ${sd} - ${endDate.toLocaleDateString("en-US", { month: "short" })} ${ed}, ${endDate.getFullYear()}`;
  };

  const getDateString = (day: number) => {
    return `${currentMonth.year}-${String(currentMonth.month).padStart(
      2,
      "0"
    )}-${String(day).padStart(2, "0")}`;
  };

  const formatSelectedDate = (dateStr: string) => {
    const [year, month, day] = dateStr.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    });
  };

  const handleDayClick = (day: number) => {
    const dateStr = getDateString(day);
    const activities = calendarData[dateStr] || {
      reps: 0,
      gym: false,
      run: { count: 0, miles: 0 },
      activity: 0,
    };
    setSelectedDay({
      date: dateStr,
      formattedDate: formatSelectedDate(dateStr),
      activities,
    });
  };

  // Show skeleton only on first load when no cached data exists
  const isInitialLoading = (calendarLoading && Object.keys(calendarData).length === 0) ||
    (goalsLoading && exercises.length === 0);

  if (isInitialLoading) {
    return <ProgressSkeleton />;
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="flex gap-1 rounded-xl bg-muted p-1">
        <button
          type="button"
          onClick={() => setActiveTab("calendar")}
          className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
            activeTab === "calendar"
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Calendar
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("goals")}
          className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
            activeTab === "goals"
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Goals
        </button>
      </div>

      {activeTab === "calendar" ? (
        <>
          {/* View Mode Selector */}
          <div className="flex items-center justify-between">
            <div className="flex gap-1 rounded-lg bg-muted p-1">
              {(["day", "week", "month"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setCalendarViewMode(mode)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                    calendarViewMode === mode
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={goToToday}
              className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              Today
            </button>
          </div>

          {/* Day View */}
          {calendarViewMode === "day" && (
            <>
              <section className="rounded-2xl border border-border bg-card p-4">
                <div className="mb-4 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={prevDay}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
                    </svg>
                  </button>
                  <div className="text-center">
                    <h2 className="text-lg font-semibold">{formatDayDate(selectedDate)}</h2>
                    {selectedDate === localDate && (
                      <span className="text-xs text-primary">Today</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={nextDay}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                    </svg>
                  </button>
                </div>

                {/* Day Activities */}
                {(() => {
                  const activities = calendarData[selectedDate] || {
                    reps: 0,
                    gym: false,
                    run: { count: 0, miles: 0 },
                    activity: 0,
                  };
                  const hasActivity = activities.reps > 0 || activities.gym || activities.run.count > 0 || activities.activity > 0;

                  return hasActivity ? (
                    <div className="space-y-3">
                      {activities.reps > 0 && (
                        <div className="flex items-center justify-between rounded-xl bg-blue-500/10 px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="h-3 w-3 rounded-full bg-blue-500" />
                            <span className="font-medium">Reps</span>
                          </div>
                          <span className="font-bold text-blue-500">{activities.reps.toLocaleString()}</span>
                        </div>
                      )}
                      {activities.gym && (
                        <div className="flex items-center justify-between rounded-xl bg-purple-500/10 px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="h-3 w-3 rounded-full bg-purple-500" />
                            <span className="font-medium">Gym</span>
                          </div>
                          <span className="font-bold text-purple-500">Completed</span>
                        </div>
                      )}
                      {activities.run.count > 0 && (
                        <div className="flex items-center justify-between rounded-xl bg-green-500/10 px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="h-3 w-3 rounded-full bg-green-500" />
                            <span className="font-medium">Running</span>
                          </div>
                          <span className="font-bold text-green-500">{activities.run.miles.toFixed(1)} mi</span>
                        </div>
                      )}
                      {activities.activity > 0 && (
                        <div className="flex items-center justify-between rounded-xl bg-orange-500/10 px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="h-3 w-3 rounded-full bg-orange-500" />
                            <span className="font-medium">Activities</span>
                          </div>
                          <span className="font-bold text-orange-500">{activities.activity}</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="py-8 text-center text-muted-foreground">
                      <p className="text-sm">No activities logged</p>
                    </div>
                  );
                })()}
              </section>
            </>
          )}

          {/* Week View */}
          {calendarViewMode === "week" && (
            <>
              <section className="rounded-2xl border border-border bg-card p-4">
                <div className="mb-4 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={prevWeek}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
                    </svg>
                  </button>
                  <h2 className="text-lg font-semibold">{formatWeekRange(selectedDate)}</h2>
                  <button
                    type="button"
                    onClick={nextWeek}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                    </svg>
                  </button>
                </div>

                {/* Week Grid */}
                <div className="mb-2 grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted-foreground">
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                    <div key={day} className="py-1">{day}</div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {getWeekDates(selectedDate).map((dateStr) => {
                    const [, , d] = dateStr.split("-").map(Number);
                    const activities = calendarData[dateStr];
                    const isToday = dateStr === localDate;
                    const isSelected = dateStr === selectedDate;
                    const hasActivity = activities && (activities.reps > 0 || activities.gym || activities.run.count > 0 || activities.activity > 0);

                    return (
                      <button
                        key={dateStr}
                        type="button"
                        onClick={() => setSelectedDate(dateStr)}
                        className={`relative flex aspect-square flex-col items-center justify-center rounded-lg text-sm transition-colors hover:bg-muted ${
                          isToday
                            ? "bg-primary text-primary-foreground font-bold"
                            : isSelected
                            ? "bg-primary/20 font-semibold"
                            : hasActivity
                            ? "bg-muted/50"
                            : ""
                        }`}
                      >
                        <span>{d}</span>
                        {hasActivity && (
                          <div className="absolute bottom-1 flex gap-0.5">
                            {activities.reps > 0 && <div className="h-1 w-1 rounded-full bg-blue-500" />}
                            {activities.gym && <div className="h-1 w-1 rounded-full bg-purple-500" />}
                            {activities.run.count > 0 && <div className="h-1 w-1 rounded-full bg-green-500" />}
                            {activities.activity > 0 && <div className="h-1 w-1 rounded-full bg-orange-500" />}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Selected Day Details */}
                <div className="mt-4 border-t border-border pt-4">
                  <h3 className="mb-3 text-sm font-medium text-muted-foreground">
                    {formatSelectedDate(selectedDate)}
                  </h3>
                  {(() => {
                    const activities = calendarData[selectedDate] || {
                      reps: 0,
                      gym: false,
                      run: { count: 0, miles: 0 },
                      activity: 0,
                    };
                    const hasActivity = activities.reps > 0 || activities.gym || activities.run.count > 0 || activities.activity > 0;

                    return hasActivity ? (
                      <div className="grid grid-cols-4 gap-2 text-center">
                        <div className="rounded-lg bg-blue-500/10 p-2">
                          <p className="text-lg font-bold text-blue-500">{activities.reps}</p>
                          <p className="text-xs text-muted-foreground">Reps</p>
                        </div>
                        <div className="rounded-lg bg-purple-500/10 p-2">
                          <p className="text-lg font-bold text-purple-500">{activities.gym ? "Yes" : "No"}</p>
                          <p className="text-xs text-muted-foreground">Gym</p>
                        </div>
                        <div className="rounded-lg bg-green-500/10 p-2">
                          <p className="text-lg font-bold text-green-500">{activities.run.miles.toFixed(1)}</p>
                          <p className="text-xs text-muted-foreground">Miles</p>
                        </div>
                        <div className="rounded-lg bg-orange-500/10 p-2">
                          <p className="text-lg font-bold text-orange-500">{activities.activity}</p>
                          <p className="text-xs text-muted-foreground">Activities</p>
                        </div>
                      </div>
                    ) : (
                      <p className="text-center text-sm text-muted-foreground">No activities logged</p>
                    );
                  })()}
                </div>

                <div className="mt-4 flex flex-wrap justify-center gap-3 text-xs">
                  <div className="flex items-center gap-1">
                    <div className="h-2 w-2 rounded-full bg-blue-500" />
                    <span className="text-muted-foreground">Reps</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="h-2 w-2 rounded-full bg-purple-500" />
                    <span className="text-muted-foreground">Gym</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="h-2 w-2 rounded-full bg-green-500" />
                    <span className="text-muted-foreground">Run</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="h-2 w-2 rounded-full bg-orange-500" />
                    <span className="text-muted-foreground">Activity</span>
                  </div>
                </div>
              </section>

              {/* Week Stats */}
              {(() => {
                const weekDates = getWeekDates(selectedDate);
                const weekStats = weekDates.reduce(
                  (acc, dateStr) => {
                    const activities = calendarData[dateStr];
                    if (activities) {
                      acc.reps += activities.reps;
                      if (activities.gym) acc.gymDays++;
                      acc.miles += activities.run.miles;
                      acc.activities += activities.activity;
                    }
                    return acc;
                  },
                  { reps: 0, gymDays: 0, miles: 0, activities: 0 }
                );

                return (
                  <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-xl border border-border bg-card p-4 text-center">
                      <p className="text-2xl font-bold tabular-nums text-blue-500">{weekStats.reps.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">Reps</p>
                    </div>
                    <div className="rounded-xl border border-border bg-card p-4 text-center">
                      <p className="text-2xl font-bold tabular-nums text-purple-500">{weekStats.gymDays}</p>
                      <p className="text-xs text-muted-foreground">Gym Days</p>
                    </div>
                    <div className="rounded-xl border border-border bg-card p-4 text-center">
                      <p className="text-2xl font-bold tabular-nums text-green-500">{weekStats.miles.toFixed(1)}</p>
                      <p className="text-xs text-muted-foreground">Miles</p>
                    </div>
                    <div className="rounded-xl border border-border bg-card p-4 text-center">
                      <p className="text-2xl font-bold tabular-nums text-orange-500">{weekStats.activities}</p>
                      <p className="text-xs text-muted-foreground">Activities</p>
                    </div>
                  </section>
                );
              })()}
            </>
          )}

          {/* Month View */}
          {calendarViewMode === "month" && (
            <>
              <section className="rounded-2xl border border-border bg-card p-4">
                <div className="mb-4 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={prevMonth}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
                    </svg>
                  </button>
                  <h2 className="text-lg font-semibold">{monthName}</h2>
                  <button
                    type="button"
                    onClick={nextMonth}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                    </svg>
                  </button>
                </div>

                <div className="mb-2 grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted-foreground">
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                    <div key={day} className="py-1">{day}</div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {calendarDays.map((day, index) => {
                    if (day === null) {
                      return <div key={`empty-${index}`} className="aspect-square" />;
                    }

                    const dateStr = getDateString(day);
                    const activities = calendarData[dateStr];
                    const isToday = dateStr === localDate;
                    const hasActivity = activities && (activities.reps > 0 || activities.gym || activities.run.count > 0 || activities.activity > 0);

                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => handleDayClick(day)}
                        className={`relative flex aspect-square flex-col items-center justify-center rounded-lg text-sm transition-colors hover:bg-muted ${
                          isToday
                            ? "bg-primary text-primary-foreground font-bold"
                            : hasActivity
                            ? "bg-muted/50"
                            : ""
                        }`}
                      >
                        <span>{day}</span>
                        {hasActivity && (
                          <div className="absolute bottom-1 flex gap-0.5">
                            {activities.reps > 0 && <div className="h-1 w-1 rounded-full bg-blue-500" />}
                            {activities.gym && <div className="h-1 w-1 rounded-full bg-purple-500" />}
                            {activities.run.count > 0 && <div className="h-1 w-1 rounded-full bg-green-500" />}
                            {activities.activity > 0 && <div className="h-1 w-1 rounded-full bg-orange-500" />}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 flex flex-wrap justify-center gap-3 text-xs">
                  <div className="flex items-center gap-1">
                    <div className="h-2 w-2 rounded-full bg-blue-500" />
                    <span className="text-muted-foreground">Reps</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="h-2 w-2 rounded-full bg-purple-500" />
                    <span className="text-muted-foreground">Gym</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="h-2 w-2 rounded-full bg-green-500" />
                    <span className="text-muted-foreground">Run</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="h-2 w-2 rounded-full bg-orange-500" />
                    <span className="text-muted-foreground">Activity</span>
                  </div>
                </div>
              </section>

              {/* Month Stats */}
              <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-border bg-card p-4 text-center">
                  <p className="text-2xl font-bold tabular-nums text-blue-500">{monthStats.totalReps.toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground">Reps</p>
                </div>
                <div className="rounded-xl border border-border bg-card p-4 text-center">
                  <p className="text-2xl font-bold tabular-nums text-purple-500">{monthStats.gymSessions}</p>
                  <p className="text-xs text-muted-foreground">Gym Days</p>
                </div>
                <div className="rounded-xl border border-border bg-card p-4 text-center">
                  <p className="text-2xl font-bold tabular-nums text-green-500">{monthStats.totalMiles.toFixed(1)}</p>
                  <p className="text-xs text-muted-foreground">Miles</p>
                </div>
                <div className="rounded-xl border border-border bg-card p-4 text-center">
                  <p className="text-2xl font-bold tabular-nums text-orange-500">{monthStats.activities}</p>
                  <p className="text-xs text-muted-foreground">Activities</p>
                </div>
              </section>
            </>
          )}

          {/* All-Time Statistics */}
          {allTimeStats && (
            <section className="space-y-4">
              <h3 className="text-lg font-semibold">All Time</h3>

              {/* Streaks */}
              <div className="rounded-xl border border-border bg-gradient-to-br from-primary/10 to-primary/5 p-4">
                <p className="mb-3 text-xs font-medium text-muted-foreground">Streaks</p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-card p-3 text-center shadow-sm">
                    <p className="text-2xl font-bold tabular-nums text-primary">{allTimeStats.currentStreak}</p>
                    <p className="text-xs text-muted-foreground">Current</p>
                  </div>
                  <div className="rounded-lg bg-card p-3 text-center shadow-sm">
                    <p className="text-2xl font-bold tabular-nums text-green-600 dark:text-green-400">{allTimeStats.bestStreak}</p>
                    <p className="text-xs text-muted-foreground">Best</p>
                  </div>
                </div>
              </div>

              {/* Totals */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-border bg-card p-3">
                  <div className="mb-1 flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/10">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-4 w-4 text-blue-500">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                    </svg>
                  </div>
                  <p className="text-xl font-bold tabular-nums">{allTimeStats.totalReps.toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground">Total Reps</p>
                </div>

                <div className="rounded-xl border border-border bg-card p-3">
                  <div className="mb-1 flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500/10">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-4 w-4 text-purple-500">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6.429 9.75 2.25 12l4.179 2.25m0-4.5 5.571 3 5.571-3m-11.142 0L2.25 7.5 12 2.25l9.75 5.25-4.179 2.25m0 0L21.75 12l-4.179 2.25m0 0 4.179 2.25L12 21.75 2.25 16.5l4.179-2.25m11.142 0-5.571 3-5.571-3" />
                    </svg>
                  </div>
                  <p className="text-xl font-bold tabular-nums">{allTimeStats.totalGymSessions}</p>
                  <p className="text-xs text-muted-foreground">Gym Sessions</p>
                </div>

                <div className="rounded-xl border border-border bg-card p-3">
                  <div className="mb-1 flex h-8 w-8 items-center justify-center rounded-lg bg-green-500/10">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-4 w-4 text-green-500">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.59 14.37a6 6 0 0 1-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 0 0 6.16-12.12A14.98 14.98 0 0 0 9.631 8.41m5.96 5.96a14.926 14.926 0 0 1-5.841 2.58m-.119-8.54a6 6 0 0 0-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 0 0-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 0 1-2.448-2.448 14.9 14.9 0 0 1 .06-.312m-2.24 2.39a4.493 4.493 0 0 0-1.757 4.306 4.493 4.493 0 0 0 4.306-1.758M16.5 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z" />
                    </svg>
                  </div>
                  <p className="text-xl font-bold tabular-nums">{allTimeStats.totalMiles.toFixed(1)}</p>
                  <p className="text-xs text-muted-foreground">Miles Run</p>
                </div>

                <div className="rounded-xl border border-border bg-card p-3">
                  <div className="mb-1 flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500/10">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-4 w-4 text-orange-500">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.562.562 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z" />
                    </svg>
                  </div>
                  <p className="text-xl font-bold tabular-nums">{allTimeStats.totalActivities}</p>
                  <p className="text-xs text-muted-foreground">Activities</p>
                </div>
              </div>

              {/* Summary */}
              <div className="rounded-xl border border-border bg-card p-3">
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div>
                    <p className="text-xl font-bold tabular-nums">{allTimeStats.activeDays}</p>
                    <p className="text-xs text-muted-foreground">Active Days</p>
                  </div>
                  <div>
                    <p className="text-xl font-bold tabular-nums">{allTimeStats.totalRuns}</p>
                    <p className="text-xs text-muted-foreground">Total Runs</p>
                  </div>
                </div>
              </div>

              {/* Start Date */}
              {allTimeStats.startDate && (
                <div className="rounded-xl border border-dashed border-border bg-muted/30 p-3 text-center">
                  <p className="text-sm text-muted-foreground">
                    Day 1:{" "}
                    {(() => {
                      const [y, m, d] = allTimeStats.startDate.split("-").map(Number);
                      const date = new Date(y, m - 1, d);
                      return date.toLocaleDateString("en-US", {
                        month: "long",
                        day: "numeric",
                        year: "numeric",
                      });
                    })()}
                  </p>
                </div>
              )}
            </section>
          )}
        </>
      ) : (
        <>
          {/* Goals Tab Content */}
          {goalsView === "list" ? (
            <>
              {/* Goals Category List */}
              <section>
                <h2 className="mb-4 text-lg font-semibold">
                  {currentYear} Goals
                </h2>
                <div className="space-y-3">
                  {/* Gym Goals Card */}
                  <button
                    type="button"
                    onClick={() => setGoalsView("gym")}
                    className="flex w-full items-center justify-between rounded-xl border border-border bg-card px-4 py-4 text-left transition-colors hover:bg-muted"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-purple-500/10">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth={2}
                          stroke="currentColor"
                          className="h-5 w-5 text-purple-500"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25H12"
                          />
                        </svg>
                      </div>
                      <div>
                        <p className="font-medium">Gym Goal</p>
                        {(() => {
                          const goal = getActiveGoal("gym");
                          if (goal?.annual_target) {
                            return (
                              <p className="text-sm text-muted-foreground">
                                {yearlyGymDays} / {goal.annual_target} days
                              </p>
                            );
                          }
                          if (goal?.scheduled_days && goal.scheduled_days.length > 0) {
                            return (
                              <p className="text-sm text-muted-foreground">
                                {formatScheduledDays(goal.scheduled_days)}
                              </p>
                            );
                          }
                          return (
                            <p className="text-sm text-muted-foreground">
                              Not set
                            </p>
                          );
                        })()}
                      </div>
                    </div>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={2}
                      stroke="currentColor"
                      className="h-5 w-5 text-muted-foreground"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="m8.25 4.5 7.5 7.5-7.5 7.5"
                      />
                    </svg>
                  </button>

                  {/* Run Goals Card */}
                  <button
                    type="button"
                    onClick={() => setGoalsView("run")}
                    className="flex w-full items-center justify-between rounded-xl border border-border bg-card px-4 py-4 text-left transition-colors hover:bg-muted"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-500/10">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth={2}
                          stroke="currentColor"
                          className="h-5 w-5 text-green-500"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M15.59 14.37a6 6 0 0 1-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 0 0 6.16-12.12A14.98 14.98 0 0 0 9.631 8.41m5.96 5.96a14.926 14.926 0 0 1-5.841 2.58m-.119-8.54a6 6 0 0 0-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 0 0-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 0 1-2.448-2.448 14.9 14.9 0 0 1 .06-.312m-2.24 2.39a4.493 4.493 0 0 0-1.757 4.306 4.493 4.493 0 0 0 4.306-1.758M16.5 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z"
                          />
                        </svg>
                      </div>
                      <div>
                        <p className="font-medium">Run Goal</p>
                        {(() => {
                          const goal = getActiveGoal("run");
                          if (goal?.annual_target) {
                            return (
                              <p className="text-sm text-muted-foreground">
                                {yearlyRunDays} / {goal.annual_target} days
                              </p>
                            );
                          }
                          if (goal?.scheduled_days && goal.scheduled_days.length > 0) {
                            return (
                              <p className="text-sm text-muted-foreground">
                                {formatScheduledDays(goal.scheduled_days)}
                              </p>
                            );
                          }
                          return (
                            <p className="text-sm text-muted-foreground">
                              Not set
                            </p>
                          );
                        })()}
                      </div>
                    </div>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={2}
                      stroke="currentColor"
                      className="h-5 w-5 text-muted-foreground"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="m8.25 4.5 7.5 7.5-7.5 7.5"
                      />
                    </svg>
                  </button>

                  {/* Rep Goals Card */}
                  <button
                    type="button"
                    onClick={() => setGoalsView("rep")}
                    className="flex w-full items-center justify-between rounded-xl border border-border bg-card px-4 py-4 text-left transition-colors hover:bg-muted"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-500/10">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth={2}
                          stroke="currentColor"
                          className="h-5 w-5 text-blue-500"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z"
                          />
                        </svg>
                      </div>
                      <div>
                        <p className="font-medium">Rep Goals</p>
                        <p className="text-sm text-muted-foreground">
                          {exercises.filter((e) => e.goal).length} /{" "}
                          {exercises.length} exercises with goals
                        </p>
                      </div>
                    </div>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={2}
                      stroke="currentColor"
                      className="h-5 w-5 text-muted-foreground"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="m8.25 4.5 7.5 7.5-7.5 7.5"
                      />
                    </svg>
                  </button>
                </div>
              </section>

              {/* Year Summary */}
              <section className="rounded-xl border border-border bg-card p-4">
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div>
                    <p className="text-2xl font-bold tabular-nums text-purple-500">
                      {yearlyGymDays}
                    </p>
                    <p className="text-sm text-muted-foreground">Gym Days</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold tabular-nums text-green-500">
                      {yearlyRunDays}
                    </p>
                    <p className="text-sm text-muted-foreground">Run Days</p>
                  </div>
                </div>
              </section>
            </>
          ) : goalsView === "gym" || goalsView === "run" ? (
            <>
              {/* Gym/Run Schedule Detail View */}
              <div className="mb-4 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setGoalsView("list")}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    className="h-5 w-5"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15.75 19.5 8.25 12l7.5-7.5"
                    />
                  </svg>
                </button>
                <h2 className="text-lg font-semibold">
                  {goalsView === "gym" ? "Gym Schedule" : "Run Schedule"}
                </h2>
              </div>

              {(() => {
                const type = goalsView as "gym" | "run";
                const isGym = type === "gym";
                const activeGoal = getActiveGoal(type);
                const currentSchedule = activeGoal?.scheduled_days || [];
                const currentAnnualTarget = activeGoal?.annual_target || null;
                const yearlyDays = type === "gym" ? yearlyGymDays : yearlyRunDays;
                const annualTargetNum = editingAnnualTarget ? parseInt(editingAnnualTarget) : 0;
                const annualProgress = annualTargetNum > 0 ? Math.min(100, Math.round((yearlyDays / annualTargetNum) * 100)) : 0;

                const hasScheduleChanges = JSON.stringify([...editingScheduledDays].sort()) !== JSON.stringify([...currentSchedule].sort());
                const hasTargetChanges = (editingAnnualTarget ? parseInt(editingAnnualTarget) : null) !== currentAnnualTarget;
                const hasUnsavedChanges = hasScheduleChanges || hasTargetChanges;

                return (
                  <section className="space-y-4">
                    {/* Annual Goal */}
                    <div className="rounded-xl border border-border bg-card p-4">
                      <h3 className="mb-3 text-sm font-medium text-muted-foreground">
                        Annual Goal
                      </h3>
                      <div className="flex items-center gap-3">
                        <input
                          type="number"
                          value={editingAnnualTarget}
                          onChange={(e) => setEditingAnnualTarget(e.target.value)}
                          placeholder="150"
                          className="h-12 w-20 rounded-xl border border-border bg-background px-2 text-center text-lg font-semibold tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
                          min="1"
                          max="365"
                        />
                        <span className="text-sm text-muted-foreground">
                          {isGym ? "gym" : "run"} days in {currentYear}
                        </span>
                      </div>
                      {annualTargetNum > 0 && (
                        <>
                          <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                annualProgress >= 100 ? "bg-green-500" : isGym ? "bg-purple-500" : "bg-green-500"
                              }`}
                              style={{ width: `${annualProgress}%` }}
                            />
                          </div>
                          <p className="mt-2 text-sm text-muted-foreground">
                            <span className={`font-semibold ${isGym ? "text-purple-500" : "text-green-500"}`}>
                              {yearlyDays}
                            </span>
                            {" / "}{annualTargetNum} days ({annualProgress}%)
                          </p>
                        </>
                      )}
                    </div>

                    {/* Weekly Schedule (for Focus page) */}
                    <div className="rounded-xl border border-border bg-card p-4">
                      <h3 className="mb-1 text-sm font-medium text-muted-foreground">
                        Weekly Schedule
                      </h3>
                      <p className="mb-3 text-xs text-muted-foreground">
                        Days to show on Focus page. You can still log any day.
                      </p>
                      <DayPicker
                        selectedDays={editingScheduledDays}
                        onChange={setEditingScheduledDays}
                        disabled={savingGoal}
                      />
                      <p className="mt-3 text-center text-sm text-muted-foreground">
                        {editingScheduledDays.length === 0
                          ? "No days scheduled (log any day)"
                          : editingScheduledDays.length === 7
                          ? "Every day"
                          : `${editingScheduledDays.length} day${editingScheduledDays.length !== 1 ? "s" : ""} per week`}
                      </p>
                    </div>

                    {/* Quick Stats */}
                    <div className="rounded-xl border border-border bg-card p-4">
                      <div className="grid grid-cols-3 gap-3 text-center">
                        <div>
                          <p className={`text-xl font-bold tabular-nums ${isGym ? "text-purple-500" : "text-green-500"}`}>
                            {type === "gym" ? weeklyGymDays : weeklyRunDays}
                          </p>
                          <p className="text-xs text-muted-foreground">This Week</p>
                        </div>
                        <div>
                          <p className={`text-xl font-bold tabular-nums ${isGym ? "text-purple-500" : "text-green-500"}`}>
                            {type === "gym" ? monthlyGymDays : monthlyRunDays}
                          </p>
                          <p className="text-xs text-muted-foreground">This Month</p>
                        </div>
                        <div>
                          <p className={`text-xl font-bold tabular-nums ${isGym ? "text-purple-500" : "text-green-500"}`}>
                            {yearlyDays}
                          </p>
                          <p className="text-xs text-muted-foreground">This Year</p>
                        </div>
                      </div>
                    </div>

                    {/* Save Button - always visible, disabled when no changes */}
                    <button
                      type="button"
                      onClick={async () => {
                        if (!user || !hasUnsavedChanges) return;
                        setSavingGoal(true);
                        try {
                          const annualTarget = editingAnnualTarget ? parseInt(editingAnnualTarget) : null;

                          if (activeGoal) {
                            // Update existing goal
                            const { data, error } = await supabase
                              .from("fitness_goals")
                              .update({
                                scheduled_days: editingScheduledDays.length > 0 ? editingScheduledDays : null,
                                annual_target: annualTarget,
                                target_days: editingScheduledDays.length || 0,
                              })
                              .eq("id", activeGoal.id)
                              .eq("user_id", user.id)
                              .select()
                              .single();

                            if (error) throw error;

                            setFitnessGoals((prev) =>
                              prev.map((g) => (g.id === activeGoal.id ? data : g))
                            );
                          } else {
                            // Create new goal
                            const { data, error } = await supabase
                              .from("fitness_goals")
                              .insert({
                                user_id: user.id,
                                goal_type: type,
                                period: "weekly",
                                target_days: editingScheduledDays.length || 0,
                                scheduled_days: editingScheduledDays.length > 0 ? editingScheduledDays : null,
                                annual_target: annualTarget,
                                year: currentYear,
                              })
                              .select()
                              .single();

                            if (error) throw error;

                            setFitnessGoals((prev) => [...prev, data]);
                          }
                          setGoalsView("list");
                        } catch (err) {
                          console.error("Failed to save:", err);
                        }
                        setSavingGoal(false);
                      }}
                      disabled={savingGoal || !hasUnsavedChanges}
                      className={`w-full rounded-xl p-3 text-sm font-medium text-white transition-colors disabled:opacity-50 ${
                        isGym ? "bg-purple-500 hover:bg-purple-600" : "bg-green-500 hover:bg-green-600"
                      }`}
                    >
                      {savingGoal ? "Saving..." : hasUnsavedChanges ? "Save" : "No Changes"}
                    </button>

                    {/* Clear Goal - subtle text button */}
                    {activeGoal && (
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteFitnessGoal(type);
                          setEditingScheduledDays([]);
                          setEditingAnnualTarget("");
                        }}
                        className="mx-auto block text-sm text-muted-foreground underline-offset-2 hover:text-red-500 hover:underline"
                      >
                        Clear Goal
                      </button>
                    )}
                  </section>
                );
              })()}
            </>
          ) : goalsView === "rep" ? (
            <>
              {/* Rep Goals List View */}
              <div className="mb-4 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setGoalsView("list")}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    className="h-5 w-5"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15.75 19.5 8.25 12l7.5-7.5"
                    />
                  </svg>
                </button>
                <h2 className="text-lg font-semibold">Rep Goals</h2>
              </div>

              <section>
                {exercises.length > 0 ? (
                  <div className="space-y-2">
                    {exercises.map((exercise) => {
                      const yearlyPercentage = exercise.goal
                        ? Math.min(
                            Math.round(
                              (exercise.yearReps / exercise.goal.goal_reps) *
                                100
                            ),
                            100
                          )
                        : 0;
                      const isYearlyComplete =
                        exercise.goal &&
                        exercise.yearReps >= exercise.goal.goal_reps;

                      return (
                        <button
                          key={exercise.id}
                          type="button"
                          onClick={() => {
                            setSelectedRepExercise(exercise);
                            setGoalsView("rep-detail");
                          }}
                          className="flex w-full items-center justify-between rounded-xl border border-border bg-card px-4 py-3 text-left transition-colors hover:bg-muted"
                        >
                          <div className="flex-1">
                            <p className="text-sm font-medium">
                              {exercise.name}
                            </p>
                            {exercise.goal ? (
                              <>
                                <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                                  <div
                                    className={`h-full rounded-full transition-all duration-300 ${
                                      isYearlyComplete
                                        ? "bg-green-500"
                                        : "bg-blue-500"
                                    }`}
                                    style={{ width: `${yearlyPercentage}%` }}
                                  />
                                </div>
                                <p className="mt-1 text-xs text-muted-foreground">
                                  {exercise.yearReps.toLocaleString()} /{" "}
                                  {exercise.goal.goal_reps.toLocaleString()}{" "}
                                  reps ({yearlyPercentage}%)
                                </p>
                              </>
                            ) : (
                              <p className="mt-1 text-xs text-muted-foreground">
                                No goal set - tap to add
                              </p>
                            )}
                          </div>
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                            strokeWidth={2}
                            stroke="currentColor"
                            className="h-4 w-4 text-muted-foreground"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="m8.25 4.5 7.5 7.5-7.5 7.5"
                            />
                          </svg>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-xl border border-border bg-card p-6 text-center">
                    <p className="text-sm text-muted-foreground">
                      No exercises yet. Add exercises from the Log tab to set
                      rep goals.
                    </p>
                  </div>
                )}
              </section>
            </>
          ) : goalsView === "rep-detail" && selectedRepExercise ? (
            <>
              {/* Rep Goal Detail View (like Gym/Run) */}
              <div className="mb-4 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setGoalsView("rep");
                    setSelectedRepExercise(null);
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    className="h-5 w-5"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15.75 19.5 8.25 12l7.5-7.5"
                    />
                  </svg>
                </button>
                <h2 className="text-lg font-semibold">{selectedRepExercise.name} Goal</h2>
              </div>

              {(() => {
                const exercise = selectedRepExercise;
                const yearlyGoal = exercise.goal?.goal_reps || 0;

                // Calculate projections based on yearly goal
                const weeksInYear = 52;
                const monthsInYear = 12;
                const weeklyProjected = yearlyGoal > 0 ? Math.round(yearlyGoal / weeksInYear) : 0;
                const monthlyProjected = yearlyGoal > 0 ? Math.round(yearlyGoal / monthsInYear) : 0;

                const getTarget = (period: "weekly" | "monthly" | "yearly") => {
                  if (!yearlyGoal) return null;
                  switch (period) {
                    case "weekly": return weeklyProjected;
                    case "monthly": return monthlyProjected;
                    case "yearly": return yearlyGoal;
                  }
                };

                const getCurrent = (period: "weekly" | "monthly" | "yearly") => {
                  switch (period) {
                    case "weekly": return exercise.weekReps;
                    case "monthly": return exercise.monthReps;
                    case "yearly": return exercise.yearReps;
                  }
                };

                return (
                  <section className="space-y-4">
                    {/* Current Progress */}
                    <div className="rounded-xl border border-border bg-card p-4">
                      <h3 className="mb-3 text-sm font-medium text-muted-foreground">
                        Current Progress
                      </h3>
                      <div className="grid grid-cols-3 gap-3 text-center">
                        <div>
                          <p className="text-xl font-bold tabular-nums text-blue-500">
                            {exercise.weekReps.toLocaleString()}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            This Week
                          </p>
                        </div>
                        <div>
                          <p className="text-xl font-bold tabular-nums text-blue-500">
                            {exercise.monthReps.toLocaleString()}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            This Month
                          </p>
                        </div>
                        <div>
                          <p className="text-xl font-bold tabular-nums text-blue-500">
                            {exercise.yearReps.toLocaleString()}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            This Year
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Goal Selection */}
                    <div className="rounded-xl border border-border bg-card p-4">
                      <h3 className="mb-3 text-sm font-medium text-muted-foreground">
                        Set Your Goal
                      </h3>
                      <p className="mb-4 text-xs text-muted-foreground">
                        Choose a period and target. Other periods will be
                        calculated automatically.
                      </p>
                      <div className="space-y-2">
                        {(["weekly", "monthly", "yearly"] as const).map(
                          (period) => {
                            // For now, only yearly is "active" since that's what we store
                            const isActive = period === "yearly" && yearlyGoal > 0;
                            const current = getCurrent(period);
                            const target = getTarget(period);
                            const percentage = target
                              ? Math.min(
                                  Math.round((current / target) * 100),
                                  100
                                )
                              : 0;

                            return (
                              <button
                                key={period}
                                type="button"
                                onClick={() => openRepGoalModal(exercise, period)}
                                className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors hover:bg-muted ${
                                  isActive
                                    ? "border-blue-500 bg-blue-500/5"
                                    : "border-border bg-card"
                                }`}
                              >
                                <div className="flex-1">
                                  <div className="flex items-center gap-2">
                                    <p className="text-sm font-medium capitalize">
                                      {period}
                                    </p>
                                    {isActive && (
                                      <span className="rounded-full bg-blue-500 px-2 py-0.5 text-xs font-medium text-white">
                                        Active
                                      </span>
                                    )}
                                  </div>
                                  {target ? (
                                    <>
                                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                                        <div
                                          className={`h-full rounded-full transition-all duration-300 ${
                                            percentage >= 100
                                              ? "bg-green-500"
                                              : "bg-blue-500"
                                          }`}
                                          style={{ width: `${percentage}%` }}
                                        />
                                      </div>
                                      <p className="mt-1 text-xs text-muted-foreground">
                                        {current.toLocaleString()} / {target.toLocaleString()} reps ({percentage}
                                        %)
                                        {!isActive && " projected"}
                                      </p>
                                    </>
                                  ) : (
                                    <p className="mt-1 text-xs text-muted-foreground">
                                      Tap to set goal
                                    </p>
                                  )}
                                </div>
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  strokeWidth={2}
                                  stroke="currentColor"
                                  className="h-4 w-4 text-muted-foreground"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="m8.25 4.5 7.5 7.5-7.5 7.5"
                                  />
                                </svg>
                              </button>
                            );
                          }
                        )}
                      </div>
                    </div>

                    {/* Calculation Info */}
                    {yearlyGoal > 0 && (
                      <div className="rounded-xl border border-border bg-muted/50 p-4">
                        <p className="text-xs text-muted-foreground">
                          <strong>Auto-calculation:</strong> Based on your yearly goal of{" "}
                          {yearlyGoal.toLocaleString()} reps, that&apos;s ~{weeklyProjected.toLocaleString()} reps/week
                          and ~{monthlyProjected.toLocaleString()} reps/month.
                        </p>
                      </div>
                    )}

                    {/* Delete Goal Button */}
                    {selectedRepExercise.goal && (
                      <button
                        type="button"
                        onClick={() => deleteRepGoal(selectedRepExercise.id)}
                        className="w-full rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-600 transition-colors hover:bg-red-100 dark:border-red-800 dark:bg-red-950 dark:text-red-400 dark:hover:bg-red-900"
                      >
                        Remove Goal
                      </button>
                    )}
                  </section>
                );
              })()}
            </>
          ) : null}
        </>
      )}

      {/* Day Details Modal */}
      {selectedDay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold">
                {selectedDay.formattedDate}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedDay(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                  className="h-5 w-5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 18 18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-xl bg-blue-500/10 px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="h-3 w-3 rounded-full bg-blue-500" />
                  <span className="font-medium">Reps</span>
                </div>
                <span className="font-bold text-blue-500">
                  {selectedDay.activities.reps.toLocaleString()}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-purple-500/10 px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="h-3 w-3 rounded-full bg-purple-500" />
                  <span className="font-medium">Gym</span>
                </div>
                <span className="font-bold text-purple-500">
                  {selectedDay.activities.gym ? "Yes" : "No"}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-green-500/10 px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="h-3 w-3 rounded-full bg-green-500" />
                  <span className="font-medium">Running</span>
                </div>
                <span className="font-bold text-green-500">
                  {selectedDay.activities.run.count > 0
                    ? `${selectedDay.activities.run.miles.toFixed(1)} mi`
                    : "None"}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-orange-500/10 px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="h-3 w-3 rounded-full bg-orange-500" />
                  <span className="font-medium">Activities</span>
                </div>
                <span className="font-bold text-orange-500">
                  {selectedDay.activities.activity}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedDay(null)}
              className="mt-6 w-full rounded-xl bg-primary py-3 font-medium text-primary-foreground"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Goal Edit Modal */}
      {showGoalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold">
                {editingGoalType === "gym" ? "Gym" : "Running"} Goal
              </h3>
              <button
                type="button"
                onClick={() => setShowGoalModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                  className="h-5 w-5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 18 18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            <p className="mb-4 text-sm text-muted-foreground">
              Set your {editingGoalPeriod} target for{" "}
              {editingGoalType === "gym" ? "gym sessions" : "running days"}.
            </p>

            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium text-muted-foreground">
                Target Days per{" "}
                {editingGoalPeriod === "weekly"
                  ? "Week"
                  : editingGoalPeriod === "monthly"
                  ? "Month"
                  : "Year"}
              </label>
              <input
                type="number"
                value={editingGoalValue}
                onChange={(e) => setEditingGoalValue(e.target.value)}
                placeholder={
                  editingGoalPeriod === "weekly"
                    ? "3"
                    : editingGoalPeriod === "monthly"
                    ? "12"
                    : "150"
                }
                min="1"
                max={
                  editingGoalPeriod === "weekly"
                    ? "7"
                    : editingGoalPeriod === "monthly"
                    ? "31"
                    : "366"
                }
                inputMode="numeric"
                className="h-12 w-full min-w-0 appearance-none rounded-xl border border-border bg-background px-4 text-center text-lg font-bold focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
                autoFocus
              />
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowGoalModal(false)}
                className="flex-1 rounded-xl border border-border py-3 font-medium hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveGoal}
                disabled={!editingGoalValue || savingGoal}
                className="flex-1 rounded-xl bg-primary py-3 font-medium text-primary-foreground disabled:opacity-50"
              >
                {savingGoal ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rep Goal Modal */}
      {showRepGoalModal && editingExercise && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold">{editingExercise.name} Goal</h3>
              <button
                type="button"
                onClick={() => {
                  setShowRepGoalModal(false);
                  setEditingExercise(null);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                  className="h-5 w-5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 18 18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            <p className="mb-4 text-sm text-muted-foreground">
              Set your {editingRepPeriod} goal for {editingExercise.name.toLowerCase()}.
            </p>

            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium text-muted-foreground">
                {editingRepPeriod === "weekly" ? "Weekly" : editingRepPeriod === "monthly" ? "Monthly" : "Yearly"} Target (reps)
              </label>
              <input
                type="number"
                value={repGoalValue}
                onChange={(e) => setRepGoalValue(e.target.value)}
                placeholder={editingRepPeriod === "weekly" ? "e.g., 200" : editingRepPeriod === "monthly" ? "e.g., 800" : "e.g., 10000"}
                min="1"
                inputMode="numeric"
                className="h-12 w-full min-w-0 appearance-none rounded-xl border border-border bg-background px-4 text-center text-lg font-bold focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
                autoFocus
              />
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowRepGoalModal(false);
                  setEditingExercise(null);
                }}
                className="flex-1 rounded-xl border border-border py-3 font-medium hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveRepGoal}
                disabled={!repGoalValue || savingRepGoal}
                className="flex-1 rounded-xl bg-primary py-3 font-medium text-primary-foreground disabled:opacity-50"
              >
                {savingRepGoal ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
