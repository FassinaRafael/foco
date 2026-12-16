/**
 * Week view blocks are narrow (about 100px on a phone), so their title wraps over as many
 * 12px lines as the block's height allows instead of being cut after a few letters.
 */
export function compactTitleLines(heightMin: number): 1 | 2 | 3 {
  if (heightMin >= 75) return 3;
  if (heightMin >= 45) return 2;
  return 1;
}

const LINE_CLAMP = { 1: "line-clamp-1", 2: "line-clamp-2", 3: "line-clamp-3" } as const;

/** Tailwind class that clamps a Week view title to the lines its block can show. */
export function compactTitleClamp(heightMin: number): string {
  return LINE_CLAMP[compactTitleLines(heightMin)];
}
