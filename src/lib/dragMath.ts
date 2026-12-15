import { clampFocusMinutes, FOCUS_MAX, FOCUS_MIN } from "../domain/focus";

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
  return clampFocusMinutes(nearestTurn(previousMinutes, angle));
}

function nearestTurn(previous: number, angle: number): number {
  const raw = (angle / 360) * MINUTES_PER_TURN;
  const turn = Math.round((previous - raw) / MINUTES_PER_TURN);
  return raw + turn * MINUTES_PER_TURN;
}

/**
 * Unclamped position of the finger, for the next move: keeps following it past 5 and 120
 * (up to one extra turn), so overshooting never flips to a far value. Emit it through
 * `clampFocusMinutes`.
 */
export function dialRawMinutes(previousRaw: number, angle: number): number {
  const next = nearestTurn(previousRaw, angle);
  return Math.min(FOCUS_MAX + MINUTES_PER_TURN, Math.max(FOCUS_MIN - MINUTES_PER_TURN, next));
}
