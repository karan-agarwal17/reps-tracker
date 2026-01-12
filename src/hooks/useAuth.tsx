"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import type { User, Session } from "@supabase/supabase-js";

type AuthContextType = {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Track which users have been checked to prevent duplicate checks
const checkedUsers = new Set<string>();

async function checkOnboardingAndRedirect(
  userId: string,
  router: ReturnType<typeof useRouter>
) {
  // Prevent multiple checks for the same user
  if (checkedUsers.has(userId)) return;
  checkedUsers.add(userId);

  try {
    // Check if user has a profile
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("onboarding_completed")
      .eq("user_id", userId)
      .single();

    if (profileError && profileError.code !== "PGRST116") {
      // PGRST116 = no rows returned, which we handle below
      console.error("Failed to check profile:", profileError);
      checkedUsers.delete(userId);
      router.push("/log"); // Default to log on error
      return;
    }

    if (!profile) {
      // No profile exists - create one for this user
      // This handles both new users (after email confirmation) and existing users
      const { error: insertError } = await supabase.from("user_profiles").insert({
        user_id: userId,
        onboarding_completed: false,
      });

      if (insertError) {
        console.error("Failed to create user profile:", insertError);
        // If we can't create profile, this might be an existing user from before
        // the onboarding feature - let them through to /log
        router.push("/log");
        return;
      }

      // Profile created, redirect to onboarding
      router.push("/onboarding");
      return;
    }

    if (profile.onboarding_completed) {
      // Onboarding already completed
      router.push("/log");
    } else {
      // Onboarding not completed - redirect to onboarding
      router.push("/onboarding");
    }
  } catch (err) {
    console.error("Failed to check onboarding status:", err);
    checkedUsers.delete(userId);
    router.push("/log"); // Default to log on error
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const initializedRef = useRef(false);
  const isPasswordRecoveryRef = useRef(false);

  useEffect(() => {
    // Prevent double initialization in strict mode
    if (initializedRef.current) return;
    initializedRef.current = true;

    let mounted = true;

    const initAuth = async () => {
      try {
        const {
          data: { session: currentSession },
        } = await supabase.auth.getSession();

        if (!mounted) return;

        if (currentSession?.user) {
          setSession(currentSession);
          setUser(currentSession.user);
          // Check onboarding status for existing sessions
          checkOnboardingAndRedirect(currentSession.user.id, router);
        } else {
          setSession(null);
          setUser(null);
        }
      } catch (err) {
        console.error("Failed to get session:", err);
        if (mounted) {
          setSession(null);
          setUser(null);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    initAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      if (!mounted) return;

      setSession(newSession);
      setUser(newSession?.user ?? null);

      if (event === "PASSWORD_RECOVERY") {
        // User clicked password reset link - set flag and redirect to reset page
        isPasswordRecoveryRef.current = true;
        router.push("/reset-password");
      } else if ((event === "SIGNED_IN" || event === "USER_UPDATED") && newSession?.user) {
        // Skip redirect if this is a password recovery flow
        if (isPasswordRecoveryRef.current) {
          return;
        }
        checkOnboardingAndRedirect(newSession.user.id, router);
      } else if (event === "SIGNED_OUT") {
        // Clear the checked users cache so the next login will properly check onboarding
        checkedUsers.clear();
        isPasswordRecoveryRef.current = false;
        router.push("/login");
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [router]);

  const signIn = useCallback(async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      return { error: error as Error | null };
    } catch (err) {
      return { error: err as Error };
    }
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          // Redirect to auth callback which will then check onboarding status
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      // Profile will be created after email confirmation when the user
      // first logs in (in checkOnboardingAndRedirect)
      return { error: error as Error | null };
    } catch (err) {
      return { error: err as Error };
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      // Clear the checked users cache so the next login will properly check onboarding
      checkedUsers.clear();
      // Clear local state immediately
      setSession(null);
      setUser(null);
      // Use scope: 'global' to ensure all sessions are cleared (helps with production cookie handling)
      const { error } = await supabase.auth.signOut({ scope: 'global' });
      if (error) {
        console.error("Sign out error:", error);
      }
      // Force redirect to login page (fallback in case SIGNED_OUT event doesn't fire)
      router.push("/login");
    } catch (err) {
      console.error("Failed to sign out:", err);
      // Even if signOut fails, redirect to login
      router.push("/login");
    }
  }, [router]);

  return (
    <AuthContext.Provider
      value={{ user, session, loading, signIn, signUp, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
