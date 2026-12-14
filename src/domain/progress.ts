export interface Progress {
  done: number;
  total: number;
  /** 0–100, rounded to the nearest integer. 0 when there is nothing to do. */
  percent: number;
}

/** Progress of a set of items that can be done or not (tasks, habits of the day). */
export function computeProgress(items: ReadonlyArray<{ done: boolean }>): Progress {
  const total = items.length;
  const done = items.filter((item) => item.done).length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return { done, total, percent };
}
