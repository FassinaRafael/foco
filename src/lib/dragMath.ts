import { clampFocusMinutes } from "../domain/focus";

const MINUTES_PER_TURN = 60;

/** Angle of a point around a center: 0–360, 0 at the top, clockwise. */
export function angleFromCenter(x: number, y: number, cx: number, cy: number): number {
  const degrees = (Math.atan2(x - cx, cy - y) * 180) / Math.PI;
  return (degrees + 360) % 360;
}

/**
 * Minutes for a dial angle (a full turn = 60 min). Picks the turn closest to the
 * previous value, so crossing the top goes 55 → 60 → 65 instead of jumping to 5.
 */
export function dialMinutes(previousMinutes: number, angle: number): number {
  const raw = (angle / 360) * MINUTES_PER_TURN;
  const turn = Math.round((previousMinutes - raw) / MINUTES_PER_TURN);
  return clampFocusMinutes(raw + turn * MINUTES_PER_TURN);
}
