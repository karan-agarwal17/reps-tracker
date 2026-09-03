export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

// Plan item structure for weekly plans (JSONB format)
export type PlanItemJson = {
  id: string;
  type: "gym" | "run" | "activity";
  activity_type_id?: string;
  name?: string;
};

export interface Database {
  public: {
    Tables: {
      exercises: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      daily_totals: {
        Row: {
          id: string;
          user_id: string;
          exercise_id: string;
          log_date: string;
          reps: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          exercise_id: string;
          log_date: string;
          reps: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          exercise_id?: string;
          log_date?: string;
          reps?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      goals: {
        Row: {
          id: string;
          user_id: string;
          exercise_id: string;
          year: number;
          goal_reps: number;
          weekly_reps: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          exercise_id: string;
          year: number;
          goal_reps: number;
          weekly_reps?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          exercise_id?: string;
          year?: number;
          goal_reps?: number;
          weekly_reps?: number | null;
          created_at?: string;
        };
        Relationships: [];
      };
      gym_sessions: {
        Row: {
          id: string;
          user_id: string;
          session_date: string;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          session_date: string;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          session_date?: string;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      notification_settings: {
        Row: {
          user_id: string;
          reminders_enabled: boolean;
          reminder_hour: number | null;
          reminder_minute: number | null;
          timezone: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          reminders_enabled?: boolean;
          reminder_hour?: number | null;
          reminder_minute?: number | null;
          timezone?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          reminders_enabled?: boolean;
          reminder_hour?: number | null;
          reminder_minute?: number | null;
          timezone?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      push_subscriptions: {
        Row: {
          id: string;
          user_id: string;
          endpoint: string;
          p256dh: string;
          auth_secret: string;
          expiration_time: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          endpoint: string;
          p256dh: string;
          auth_secret: string;
          expiration_time?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          endpoint?: string;
          p256dh?: string;
          auth_secret?: string;
          expiration_time?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      runs: {
        Row: {
          id: string;
          user_id: string;
          run_date: string;
          run_type: "indoor" | "outdoor";
          distance_miles: number;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          run_date: string;
          run_type: "indoor" | "outdoor";
          distance_miles: number;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          run_date?: string;
          run_type?: "indoor" | "outdoor";
          distance_miles?: number;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      activities: {
        Row: {
          id: string;
          user_id: string;
          activity_date: string;
          activity_type: string;
          activity_type_id: string | null;
          duration_minutes: number | null;
          subtype: string | null;
          distance_miles: number | null;
          holes: number | null;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          activity_date: string;
          activity_type: string;
          activity_type_id?: string | null;
          duration_minutes?: number | null;
          subtype?: string | null;
          distance_miles?: number | null;
          holes?: number | null;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          activity_date?: string;
          activity_type?: string;
          activity_type_id?: string | null;
          duration_minutes?: number | null;
          subtype?: string | null;
          distance_miles?: number | null;
          holes?: number | null;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      activity_types: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          icon: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          icon?: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          icon?: string;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      fitness_goals: {
        Row: {
          id: string;
          user_id: string;
          goal_type: "gym" | "run";
          period: "weekly" | "monthly" | "yearly";
          target_days: number;
          year: number;
          scheduled_days: number[] | null;
          annual_target: number | null;
          days_per_week: number | null;
          weekly_template: PlanItemJson[][] | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          goal_type: "gym" | "run";
          period: "weekly" | "monthly" | "yearly";
          target_days: number;
          year: number;
          scheduled_days?: number[] | null;
          annual_target?: number | null;
          days_per_week?: number | null;
          weekly_template?: PlanItemJson[][] | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          goal_type?: "gym" | "run";
          period?: "weekly" | "monthly" | "yearly";
          target_days?: number;
          year?: number;
          scheduled_days?: number[] | null;
          annual_target?: number | null;
          days_per_week?: number | null;
          weekly_template?: PlanItemJson[][] | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      weekly_reschedules: {
        Row: {
          id: string;
          user_id: string;
          goal_type: "gym" | "run";
          week_start: string;
          original_day: number;
          new_day: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          goal_type: "gym" | "run";
          week_start: string;
          original_day: number;
          new_day: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          goal_type?: "gym" | "run";
          week_start?: string;
          original_day?: number;
          new_day?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      offline_sync_queue: {
        Row: {
          id: string;
          user_id: string;
          operation_type: "INSERT" | "UPDATE" | "DELETE" | "UPSERT";
          table_name: string;
          record_id: string | null;
          payload: Record<string, unknown>;
          created_at: string;
          synced_at: string | null;
          sync_error: string | null;
          retry_count: number;
        };
        Insert: {
          id?: string;
          user_id: string;
          operation_type: "INSERT" | "UPDATE" | "DELETE" | "UPSERT";
          table_name: string;
          record_id?: string | null;
          payload: Record<string, unknown>;
          created_at?: string;
          synced_at?: string | null;
          sync_error?: string | null;
          retry_count?: number;
        };
        Update: {
          id?: string;
          user_id?: string;
          operation_type?: "INSERT" | "UPDATE" | "DELETE" | "UPSERT";
          table_name?: string;
          record_id?: string | null;
          payload?: Record<string, unknown>;
          created_at?: string;
          synced_at?: string | null;
          sync_error?: string | null;
          retry_count?: number;
        };
        Relationships: [];
      };
      user_profiles: {
        Row: {
          id: string;
          user_id: string;
          onboarding_completed: boolean;
          first_name: string | null;
          last_name: string | null;
          season_number: number;
          season_name: string | null;
          season_start_date: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          onboarding_completed?: boolean;
          first_name?: string | null;
          last_name?: string | null;
          season_number?: number;
          season_name?: string | null;
          season_start_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          onboarding_completed?: boolean;
          first_name?: string | null;
          last_name?: string | null;
          season_number?: number;
          season_name?: string | null;
          season_start_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      badges: {
        Row: {
          id: string;
          user_id: string;
          badge_key: string;
          season_number: number;
          earned_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          badge_key: string;
          season_number?: number;
          earned_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          badge_key?: string;
          season_number?: number;
          earned_at?: string;
        };
        Relationships: [];
      };
      weekly_plans: {
        Row: {
          id: string;
          user_id: string;
          week_start: string;
          day_plans: PlanItemJson[][];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          week_start: string;
          day_plans: PlanItemJson[][];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          week_start?: string;
          day_plans?: PlanItemJson[][];
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}

export type Exercise = Database["public"]["Tables"]["exercises"]["Row"];
export type DailyTotal = Database["public"]["Tables"]["daily_totals"]["Row"];
export type Goal = Database["public"]["Tables"]["goals"]["Row"];
export type GymSession = Database["public"]["Tables"]["gym_sessions"]["Row"];
export type Run = Database["public"]["Tables"]["runs"]["Row"];
export type Activity = Database["public"]["Tables"]["activities"]["Row"];
export type ActivityType = Database["public"]["Tables"]["activity_types"]["Row"];
export type FitnessGoal = Database["public"]["Tables"]["fitness_goals"]["Row"];
export type UserProfile = Database["public"]["Tables"]["user_profiles"]["Row"];
export type WeeklyReschedule = Database["public"]["Tables"]["weekly_reschedules"]["Row"];
export type OfflineSyncQueue = Database["public"]["Tables"]["offline_sync_queue"]["Row"];
export type WeeklyPlan = Database["public"]["Tables"]["weekly_plans"]["Row"];
export type Badge = Database["public"]["Tables"]["badges"]["Row"];
export type NotificationSettings = Database["public"]["Tables"]["notification_settings"]["Row"];
export type PushSubscription = Database["public"]["Tables"]["push_subscriptions"]["Row"];
