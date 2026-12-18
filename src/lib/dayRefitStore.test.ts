import { beforeEach, describe, expect, it } from "vitest";
import {
  getDayRefit,
  markRefitSeen,
  pauseRefit,
  recordRefit,
  resetRefit,
  skipUnplaced,
} from "./dayRefitStore";

const TODAY = "2026-12-16";

beforeEach(() => {
  localStorage.clear();
});

describe("dayRefitStore", () => {
  it("merges the day's refits, keeping each task's first time", () => {
    recordRefit(TODAY, [{ id: "a", from: "09:00", to: "10:05" }]);
    recordRefit(TODAY, [
      { id: "a", from: "10:05", to: "11:00" },
      { id: "b", from: "12:00", to: "12:30" },
    ]);
    expect(getDayRefit(TODAY).moves).toEqual([
      { id: "a", from: "09:00", to: "11:00" },
      { id: "b", from: "12:00", to: "12:30" },
    ]);
  });

  it("starts a new list once the notice was closed", () => {
    recordRefit(TODAY, [{ id: "a", from: "09:00", to: "10:05" }]);
    markRefitSeen(TODAY);
    expect(getDayRefit(TODAY).moves).toEqual([]);
    recordRefit(TODAY, [{ id: "a", from: "10:05", to: "11:00" }]);
    expect(getDayRefit(TODAY).moves).toEqual([{ id: "a", from: "10:05", to: "11:00" }]);
  });

  it("pauses for the day, until the day is fitted again", () => {
    skipUnplaced(TODAY, ["x"]);
    pauseRefit(TODAY);
    expect(getDayRefit(TODAY)).toMatchObject({ paused: true, skipped: ["x"] });
    resetRefit();
    expect(getDayRefit(TODAY)).toEqual({ day: TODAY, moves: [] });
  });

  it("reads another day's entry as empty", () => {
    pauseRefit("2026-12-15");
    expect(getDayRefit(TODAY)).toEqual({ day: TODAY, moves: [] });
  });
});
