import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";

export interface PointerDragHandlers {
  onStart?: (event: PointerEvent) => void;
  onMove: (info: { dx: number; dy: number; event: PointerEvent }) => void;
  onEnd?: (info: { dx: number; dy: number; velocityY: number }) => void;
}

const VELOCITY_WINDOW_MS = 100;
/** Shorter than a frame, the speed is noise (a tap that barely moved), not a flick. */
const MIN_VELOCITY_SPAN_MS = 16;

/**
 * Drag with Pointer Events and pointer capture: `dx`/`dy` are measured from the
 * pointerdown; `velocityY` (px/ms) from the last ~100 ms of movement.
 */
export function usePointerDrag(handlers: PointerDragHandlers): {
  onPointerDown: (event: ReactPointerEvent) => void;
} {
  const handlersRef = useRef(handlers);
  useEffect(() => {
    handlersRef.current = handlers;
  });

  function onPointerDown(event: ReactPointerEvent) {
    if (event.button !== 0) return;
    const target = event.currentTarget as HTMLElement;
    const pointerId = event.pointerId;
    const startX = event.clientX;
    const startY = event.clientY;
    let samples = [{ t: event.timeStamp, y: startY }];

    try {
      target.setPointerCapture(pointerId);
    } catch {
      // Capture can fail for synthetic or already-released pointers; listeners still work.
    }
    handlersRef.current.onStart?.(event.nativeEvent);

    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      samples.push({ t: e.timeStamp, y: e.clientY });
      samples = samples.filter((sample) => e.timeStamp - sample.t <= VELOCITY_WINDOW_MS);
      handlersRef.current.onMove({ dx: e.clientX - startX, dy: e.clientY - startY, event: e });
    };
    const end = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      target.removeEventListener("pointermove", move);
      target.removeEventListener("pointerup", end);
      target.removeEventListener("pointercancel", end);
      try {
        target.releasePointerCapture(pointerId);
      } catch {
        // Already released.
      }
      const first = samples[0];
      const elapsed = first ? e.timeStamp - first.t : 0;
      const velocityY =
        first && elapsed >= MIN_VELOCITY_SPAN_MS ? (e.clientY - first.y) / elapsed : 0;
      handlersRef.current.onEnd?.({
        dx: e.clientX - startX,
        dy: e.type === "pointercancel" ? 0 : e.clientY - startY,
        velocityY: e.type === "pointercancel" ? 0 : velocityY,
      });
    };

    target.addEventListener("pointermove", move);
    target.addEventListener("pointerup", end);
    target.addEventListener("pointercancel", end);
  }

  return { onPointerDown };
}
