"use client";

import { useRef, useCallback } from "react";

interface DateNavigatorProps {
  selectedDate: string;
  onPrevious: () => void;
  onNext: () => void;
  onToday?: () => void;
  canGoPrev?: boolean;
  canGoNext?: boolean;
  isToday?: boolean;
  formatDate?: (date: string) => string;
}

function defaultFormatDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

const SWIPE_THRESHOLD = 50;

export default function DateNavigator({
  selectedDate,
  onPrevious,
  onNext,
  onToday,
  canGoPrev = true,
  canGoNext = true,
  isToday = false,
  formatDate = defaultFormatDate,
}: DateNavigatorProps) {
  const touchStartXRef = useRef(0);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
  }, []);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    const delta = e.changedTouches[0].clientX - touchStartXRef.current;
    if (delta > SWIPE_THRESHOLD && canGoPrev) {
      onPrevious();
    } else if (delta < -SWIPE_THRESHOLD && canGoNext) {
      onNext();
    }
  }, [canGoPrev, canGoNext, onPrevious, onNext]);

  return (
    <div
      className="flex items-center gap-2"
      style={{ touchAction: "pan-y" }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <button
        type="button"
        onClick={onPrevious}
        disabled={!canGoPrev}
        className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
          canGoPrev
            ? "text-muted-foreground hover:bg-muted hover:text-foreground"
            : "text-muted-foreground/30 cursor-not-allowed"
        }`}
        aria-label="Previous day"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
        </svg>
      </button>
      <div className="text-center min-w-[120px]">
        <p className="text-sm font-medium text-foreground transition-opacity duration-150">{formatDate(selectedDate)}</p>
        {!isToday && onToday && (
          <button
            type="button"
            onClick={onToday}
            className="text-xs text-primary hover:underline"
          >
            Go to today
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={onNext}
        disabled={!canGoNext}
        className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
          canGoNext
            ? "text-muted-foreground hover:bg-muted hover:text-foreground"
            : "text-muted-foreground/30 cursor-not-allowed"
        }`}
        aria-label="Next day"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
        </svg>
      </button>
    </div>
  );
}
