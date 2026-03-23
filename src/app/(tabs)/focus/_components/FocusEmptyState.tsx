interface FocusEmptyStateProps {
  onSetupPlan: () => void;
}

export default function FocusEmptyState({ onSetupPlan }: FocusEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500/8 to-indigo-500/5 dark:from-blue-500/15 dark:to-indigo-500/8 px-6 py-16 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className="h-8 w-8 text-primary"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 3v1.5M3 21v-6m0 0 2.77-.693a9 9 0 0 1 6.208.682l.108.054a9 9 0 0 0 6.086.71l3.114-.732a48.524 48.524 0 0 1-.005-10.499l-3.11.732a9 9 0 0 1-6.085-.711l-.108-.054a9 9 0 0 0-6.208-.682L3 4.5M3 15V4.5"
          />
        </svg>
      </div>
      <h3 className="mb-2 text-lg font-bold">No goals set yet</h3>
      <p className="mb-6 max-w-xs text-sm text-muted-foreground">
        Set up your weekly workout plan and rep goals to see your daily targets here.
      </p>
      <button
        onClick={onSetupPlan}
        className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-95"
      >
        Set up weekly plan
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className="h-4 w-4"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"
          />
        </svg>
      </button>
    </div>
  );
}
