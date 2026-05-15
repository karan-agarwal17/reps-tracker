"use client";

import { type InputHTMLAttributes, forwardRef } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className = "", id, ...rest }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, "-");

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="text-sm font-medium text-muted-foreground"
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={`h-12 w-full rounded-[var(--r-md)] border border-[var(--glass-border)] bg-[var(--glass-bg)] px-4 text-base text-foreground outline-none transition-all placeholder:text-muted-foreground/50 focus:border-brand-hot focus:ring-2 focus:ring-brand-hot/20 backdrop-blur-sm ${error ? "border-red-500 focus:ring-red-500/20" : ""} ${className}`}
          {...rest}
        />
        {error && (
          <p className="text-xs font-medium text-red-500">{error}</p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
