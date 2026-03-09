"use client";

import { useState, useRef, useCallback, ReactNode } from "react";
import { hapticMedium } from "@/lib/haptics";

type SwipeableItemProps = {
  children: ReactNode;
  onDelete: () => void;
  deleteLabel?: string;
};

export function SwipeableItem({ children, onDelete, deleteLabel = "Delete" }: SwipeableItemProps) {
  const [translateX, setTranslateX] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const startXRef = useRef(0);
  const currentXRef = useRef(0);
  const isDraggingRef = useRef(false);
  const pointerTypeRef = useRef<string>("");
  const didCrossThresholdRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const DELETE_THRESHOLD = 80; // Width of delete button
  const SNAP_THRESHOLD = 40; // How far to drag before it snaps open

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    startXRef.current = e.touches[0].clientX;
    currentXRef.current = translateX;
    isDraggingRef.current = true;
    didCrossThresholdRef.current = false;
    if (contentRef.current) contentRef.current.style.transitionDuration = "0ms";
  }, [translateX]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isDraggingRef.current) return;

    const currentX = e.touches[0].clientX;
    const diff = currentX - startXRef.current;
    let newTranslate = currentXRef.current + diff;

    // Limit the swipe range
    newTranslate = Math.max(-DELETE_THRESHOLD, Math.min(0, newTranslate));

    // Haptic when crossing threshold
    if (!didCrossThresholdRef.current && newTranslate < -SNAP_THRESHOLD) {
      didCrossThresholdRef.current = true;
      hapticMedium();
    }

    setTranslateX(newTranslate);
  }, []);

  const handleTouchEnd = useCallback(() => {
    isDraggingRef.current = false;
    if (contentRef.current) contentRef.current.style.transitionDuration = "200ms";

    // Snap to open or closed position
    if (translateX < -SNAP_THRESHOLD) {
      setTranslateX(-DELETE_THRESHOLD);
      setIsOpen(true);
    } else {
      setTranslateX(0);
      setIsOpen(false);
    }
  }, [translateX]);

  // Pointer events for trackpad/mouse support
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    // Skip touch events — handled by touch handlers above
    if (e.pointerType === "touch") return;
    pointerTypeRef.current = e.pointerType;
    startXRef.current = e.clientX;
    currentXRef.current = translateX;
    isDraggingRef.current = true;
    didCrossThresholdRef.current = false;
    if (contentRef.current) contentRef.current.style.transitionDuration = "0ms";
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }, [translateX]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!isDraggingRef.current || e.pointerType === "touch") return;

    const diff = e.clientX - startXRef.current;
    let newTranslate = currentXRef.current + diff;
    newTranslate = Math.max(-DELETE_THRESHOLD, Math.min(0, newTranslate));

    if (!didCrossThresholdRef.current && newTranslate < -SNAP_THRESHOLD) {
      didCrossThresholdRef.current = true;
    }

    setTranslateX(newTranslate);
  }, []);

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    if (e.pointerType === "touch") return;
    isDraggingRef.current = false;
    if (contentRef.current) contentRef.current.style.transitionDuration = "200ms";

    if (translateX < -SNAP_THRESHOLD) {
      setTranslateX(-DELETE_THRESHOLD);
      setIsOpen(true);
    } else {
      setTranslateX(0);
      setIsOpen(false);
    }
  }, [translateX]);

  const handleClose = useCallback(() => {
    setTranslateX(0);
    setIsOpen(false);
  }, []);

  const handleDelete = useCallback(() => {
    onDelete();
    setTranslateX(0);
    setIsOpen(false);
  }, [onDelete]);

  // Close when clicking outside
  const handleClickOutside = useCallback((e: React.MouseEvent) => {
    if (isOpen && containerRef.current && !containerRef.current.contains(e.target as Node)) {
      handleClose();
    }
  }, [isOpen, handleClose]);

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden rounded-xl"
      onClick={handleClickOutside}
    >
      {/* Delete button (revealed on swipe) */}
      <div
        className="absolute inset-y-0 right-0 flex items-center"
        style={{ width: DELETE_THRESHOLD }}
      >
        <button
          type="button"
          onClick={handleDelete}
          className="flex h-full w-full items-center justify-center bg-red-500 text-white font-medium text-sm"
        >
          {deleteLabel}
        </button>
      </div>

      {/* Main content */}
      <div
        ref={contentRef}
        className="relative bg-card transition-transform duration-200 ease-out"
        style={{
          transform: `translateX(${translateX}px)`,
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        {children}
      </div>
    </div>
  );
}
