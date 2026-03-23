"use client";

import { useEffect, useRef, useState } from "react";

interface AnimatedNumberProps {
  value: number;
  className?: string;
}

function Digit({ digit, animating }: { digit: string; animating: boolean }) {
  return (
    <span className="inline-block overflow-hidden" style={{ height: "1.2em" }}>
      <span
        className={animating ? "digit-enter" : ""}
        style={{ display: "block", lineHeight: "1.2em" }}
      >
        {digit}
      </span>
    </span>
  );
}

export default function AnimatedNumber({ value, className = "" }: AnimatedNumberProps) {
  const prevValueRef = useRef(value);
  const [animatingIndices, setAnimatingIndices] = useState<Set<number>>(new Set());
  const digits = String(value).split("");

  useEffect(() => {
    if (prevValueRef.current === value) return;

    const prevDigits = String(prevValueRef.current).split("");
    const newDigits = String(value).split("");

    // Find which digit positions changed
    const changed = new Set<number>();
    const maxLen = Math.max(prevDigits.length, newDigits.length);
    for (let i = 0; i < maxLen; i++) {
      const prevD = prevDigits[prevDigits.length - 1 - i];
      const newD = newDigits[newDigits.length - 1 - i];
      if (prevD !== newD) {
        changed.add(newDigits.length - 1 - i);
      }
    }

    // If digit count changed, animate all
    if (prevDigits.length !== newDigits.length) {
      for (let i = 0; i < newDigits.length; i++) changed.add(i);
    }

    queueMicrotask(() => setAnimatingIndices(changed));
    prevValueRef.current = value;

    const timer = setTimeout(() => setAnimatingIndices(new Set()), 200);
    return () => clearTimeout(timer);
  }, [value]);

  return (
    <span className={`inline-flex tabular-nums ${className}`}>
      {digits.map((d, i) => (
        <Digit key={`${i}-${d}`} digit={d} animating={animatingIndices.has(i)} />
      ))}
    </span>
  );
}
