"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/lib/supabase/client";

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    async function checkAndRedirect() {
      if (loading) return;
      
      if (!user) {
        router.push("/login");
        return;
      }

      try {
        const { data: profile } = await supabase
          .from("user_profiles")
          .select("onboarding_completed")
          .eq("user_id", user.id)
          .single();

        if (!profile || profile.onboarding_completed) {
          router.push("/log");
        } else {
          router.push("/onboarding");
        }
      } catch {
        router.push("/log");
      }
    }

    checkAndRedirect();
  }, [user, loading, router]);

  return null;
}
