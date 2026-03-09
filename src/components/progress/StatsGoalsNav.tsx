"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function StatsGoalsNav() {
  const pathname = usePathname();
  const isGoals = pathname.startsWith("/progress/goals");

  return (
    <div className="flex gap-1 rounded-xl bg-muted p-1">
      <Link
        href="/progress"
        className={`flex-1 rounded-lg px-3 py-2 text-center text-sm font-medium transition-colors ${
          !isGoals
            ? "bg-card text-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground"
        }`}
      >
        Stats
      </Link>
      <Link
        href="/progress/goals"
        className={`flex-1 rounded-lg px-3 py-2 text-center text-sm font-medium transition-colors ${
          isGoals
            ? "bg-card text-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground"
        }`}
      >
        Goals
      </Link>
    </div>
  );
}
