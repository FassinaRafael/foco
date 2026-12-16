import { describe, expect, it } from "vitest";
import { groupNotesByRecency } from "./notes";

const today = "2026-12-14";

function note(id: string, updatedAt: string, pinned = false) {
  return { id, updatedAt, pinned };
}

function ids(groups: ReturnType<typeof groupNotesByRecency<ReturnType<typeof note>>>) {
  return groups.map((group) => [group.key, group.notes.map((n) => n.id)]);
}

describe("groupNotesByRecency", () => {
  it("puts pinned notes first and the rest by the day of the last edit", () => {
    const notes = [
      note("old", "2026-10-01T12:00:00-03:00"),
      note("today", "2026-12-14T08:00:00-03:00"),
      note("pinned-old", "2026-01-01T12:00:00-03:00", true),
      note("week", "2026-12-08T12:00:00-03:00"),
      note("month", "2026-11-15T12:00:00-03:00"),
    ];
    expect(ids(groupNotesByRecency(notes, today))).toEqual([
      ["pinned", ["pinned-old"]],
      ["today", ["today"]],
      ["last7", ["week"]],
      ["last30", ["month"]],
      ["older", ["old"]],
    ]);
  });

  it("orders each section by most recent edit and leaves empty sections out", () => {
    const notes = [
      note("a", "2026-12-14T08:00:00-03:00"),
      note("b", "2026-12-14T09:00:00-03:00"),
      note("c", "2026-12-12T09:00:00-03:00"),
    ];
    expect(ids(groupNotesByRecency(notes, today))).toEqual([
      ["today", ["b", "a"]],
      ["last7", ["c"]],
    ]);
  });

  it("draws the boundaries on local days", () => {
    const notes = [
      note("late-yesterday", "2026-12-13T23:30:00-03:00"), // already the 14th in UTC
      note("day-7", "2026-12-08T00:10:00-03:00"),
      note("day-8", "2026-12-07T23:50:00-03:00"),
      note("day-30", "2026-11-15T10:00:00-03:00"),
      note("day-31", "2026-11-14T10:00:00-03:00"),
      note("future", "2026-12-20T10:00:00-03:00"),
    ];
    expect(ids(groupNotesByRecency(notes, today))).toEqual([
      ["today", ["future"]],
      ["last7", ["late-yesterday", "day-7"]],
      ["last30", ["day-8", "day-30"]],
      ["older", ["day-31"]],
    ]);
  });

  it("returns no sections for no notes", () => {
    expect(groupNotesByRecency([], today)).toEqual([]);
  });
});
