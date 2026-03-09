"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { hapticLight } from "@/lib/haptics";

interface TappableNumberProps {
  value: number;
  onChange: (newValue: number) => void;
  min?: number;
  className?: string;
  label?: string;
}

export default function TappableNumber({
  value,
  onChange,
  min = 0,
  className = "",
  label = "reps",
}: TappableNumberProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const startEditing = useCallback(
    (e: React.MouseEvent | React.TouchEvent) => {
      e.stopPropagation();
      e.preventDefault();
      setEditValue(String(value));
      setIsEditing(true);
    },
    [value]
  );

  const confirm = useCallback(() => {
    const parsed = parseInt(editValue, 10);
    if (!isNaN(parsed) && parsed >= min) {
      if (parsed !== value) {
        hapticLight();
        onChange(parsed);
      }
    }
    setIsEditing(false);
  }, [editValue, min, value, onChange]);

  const cancel = useCallback(() => {
    setIsEditing(false);
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      e.stopPropagation();
      if (e.key === "Enter") {
        confirm();
      } else if (e.key === "Escape") {
        cancel();
      }
    },
    [confirm, cancel]
  );

  if (isEditing) {
    return (
      <input
        ref={inputRef}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        enterKeyHint="done"
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
        onBlur={confirm}
        onKeyDown={handleKeyDown}
        onClick={(e) => e.stopPropagation()}
        className={`bg-transparent text-center font-bold tabular-nums outline-none ring-2 ring-primary rounded-lg ${className}`}
        style={{ width: `${Math.max(2, editValue.length + 1)}ch`, fontSize: "max(1em, 16px)" }}
        aria-label={`Edit ${label}`}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={startEditing}
      className={`font-bold tabular-nums cursor-text rounded-lg transition-colors hover:bg-muted/50 active:bg-muted ${className}`}
      aria-label={`Tap to edit ${label}: ${value}`}
    >
      {value}
    </button>
  );
}
