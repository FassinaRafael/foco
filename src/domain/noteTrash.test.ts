import { describe, expect, it } from "vitest";
import {
  TRASH_DAYS,
  daysInTrash,
  inTrashLabel,
  isTrashExpired,
  sortTrashedNotes,
  trashDaysLeft,
  trashDaysLeftLabel,
  trashExpiryDay,
  trashStatusLabel,
} from "./noteTrash";

describe("note trash rules", () => {
  it("erases a note 30 local days after the day it went to the trash", () => {
    expect(TRASH_DAYS).toBe(30);
    // 23:30 in São Paulo is already the next day in UTC: the local day counts.
    expect(trashExpiryDay("2026-12-01T23:30:00-03:00")).toBe("2026-12-31");
  });

  it("counts the days left and the days in the trash by local day", () => {
    const deletedAt = "2026-12-01T10:00:00-03:00";
    expect(trashDaysLeft(deletedAt, "2026-12-01")).toBe(30);
    expect(trashDaysLeft(deletedAt, "2026-12-29")).toBe(2);
    expect(trashDaysLeft(deletedAt, "2026-12-30")).toBe(1);
    expect(trashDaysLeft(deletedAt, "2026-12-31")).toBe(0);
    expect(daysInTrash(deletedAt, "2026-12-01")).toBe(0);
    expect(daysInTrash(deletedAt, "2026-12-04")).toBe(3);
  });

  it("treats a trash date in the future (clock changed) as today", () => {
    const deletedAt = "2026-12-10T10:00:00-03:00";
    expect(daysInTrash(deletedAt, "2026-12-05")).toBe(0);
    expect(trashDaysLeft(deletedAt, "2026-12-05")).toBe(30);
  });

  it("only expires notes that are in the trash and past their 30 days", () => {
    expect(isTrashExpired({}, "2027-06-01")).toBe(false);
    expect(isTrashExpired({ deletedAt: "2026-12-01T10:00:00-03:00" }, "2026-12-30")).toBe(false);
    expect(isTrashExpired({ deletedAt: "2026-12-01T10:00:00-03:00" }, "2026-12-31")).toBe(true);
    expect(isTrashExpired({ deletedAt: "2026-12-01T10:00:00-03:00" }, "2027-02-01")).toBe(true);
  });

  it("lists the note that went to the trash last first", () => {
    const notes = [
      { id: "a", deletedAt: "2026-12-01T10:00:00-03:00" },
      { id: "b", deletedAt: "2026-12-03T10:00:00-03:00" },
      { id: "c", deletedAt: "2026-12-02T10:00:00-03:00" },
    ];
    expect(sortTrashedNotes(notes).map((note) => note.id)).toEqual(["b", "c", "a"]);
  });

  it("words the days left and the days in the trash", () => {
    expect(trashDaysLeftLabel(12)).toBe("Apaga em 12 dias");
    expect(trashDaysLeftLabel(2)).toBe("Apaga em 2 dias");
    expect(trashDaysLeftLabel(1)).toBe("Apaga amanhã");
    expect(trashDaysLeftLabel(0)).toBe("Apaga hoje");
    expect(inTrashLabel(0)).toBe("Na lixeira desde hoje");
    expect(inTrashLabel(1)).toBe("Na lixeira há 1 dia");
    expect(inTrashLabel(5)).toBe("Na lixeira há 5 dias");
  });

  it("sums up a trashed note's status", () => {
    expect(trashStatusLabel("2026-12-01T10:00:00-03:00", "2026-12-04")).toBe(
      "Na lixeira há 3 dias · apaga em 27 dias",
    );
    expect(trashStatusLabel("2026-12-01T10:00:00-03:00", "2026-12-30")).toBe(
      "Na lixeira há 29 dias · apaga amanhã",
    );
  });
});
