import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "../db";
import { createEvent } from "./eventsRepo";
import { createHabit, setHabitDone } from "./habitsRepo";
import { moveHabitDay, saveEventMovingHabit, undoHabitMove } from "./habitMovesRepo";
import { localDateTime } from "../../domain/events";

// Friday 2026-12-18, 10:00 in São Paulo. Academia: Mon, Tue, Thu, Fri.
const FRI = "2026-12-18";
const SAT = "2026-12-19";
const SUN = "2026-12-20";

beforeEach(async () => {
  await db.delete();
  await db.open();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-18T10:00:00-03:00"));
});

afterEach(() => {
  vi.useRealTimers();
});

async function academia() {
  return createHabit({ name: "Academia", schedule: { type: "weekdays", days: [1, 2, 4, 5] } });
}

describe("moveHabitDay", () => {
  it("moves the day and a one-day event, and undoes both", async () => {
    const habit = await academia();
    const event = await createEvent({
      title: "Academia",
      start: localDateTime(FRI, "18:00"),
      end: localDateTime(FRI, "19:00"),
      habitId: habit.id,
    });

    const snapshot = await moveHabitDay(habit.id, FRI, SAT, { shiftMinutes: 30 });
    expect((await db.habits.get(habit.id))?.moves).toEqual([{ from: FRI, to: SAT }]);
    expect(await db.events.get(event.id)).toMatchObject({
      start: localDateTime(SAT, "18:30"),
      end: localDateTime(SAT, "19:30"),
      habitMove: { from: FRI },
    });

    await undoHabitMove(snapshot);
    expect(await db.habits.get(habit.id)).toEqual(habit);
    expect(await db.events.get(event.id)).toEqual(event);
  });

  it("skips the day of a repeating event and makes a one-day copy", async () => {
    const habit = await academia();
    const series = await createEvent({
      title: "Academia",
      start: localDateTime("2026-12-14", "18:00"),
      end: localDateTime("2026-12-14", "19:00"),
      repeat: { type: "weekly", interval: 1, days: [1, 2, 4, 5] },
      habitId: habit.id,
    });

    const snapshot = await moveHabitDay(habit.id, FRI, SAT);
    expect((await db.events.get(series.id))?.skipDates).toEqual([FRI]);
    const [copy] = await db.events.where("id").anyOf(snapshot.createdIds).toArray();
    expect(copy).toMatchObject({
      title: "Academia",
      start: localDateTime(SAT, "18:00"),
      end: localDateTime(SAT, "19:00"),
      habitId: habit.id,
      habitMove: { from: FRI, seriesId: series.id },
    });
    expect(copy).not.toHaveProperty("repeat");

    // Moving it again keeps Friday as the original day; back to Friday returns the series day.
    await moveHabitDay(habit.id, SAT, SUN);
    expect((await db.events.get(copy!.id))?.start).toBe(localDateTime(SUN, "18:00"));
    expect((await db.habits.get(habit.id))?.moves).toEqual([{ from: FRI, to: SUN }]);

    await moveHabitDay(habit.id, SUN, FRI);
    expect(await db.events.get(copy!.id)).toBeUndefined();
    expect(await db.events.get(series.id)).not.toHaveProperty("skipDates");
    expect(await db.habits.get(habit.id)).not.toHaveProperty("moves");
  });

  it("can leave the events where they are", async () => {
    const habit = await academia();
    const event = await createEvent({
      title: "Academia",
      start: localDateTime(FRI, "18:00"),
      habitId: habit.id,
    });
    await moveHabitDay(habit.id, FRI, SAT, { moveEvents: false });
    expect(await db.events.get(event.id)).toEqual(event);
  });

  it("refuses a day that already has the habit or a done day", async () => {
    const habit = await academia();
    await expect(moveHabitDay(habit.id, FRI, "2026-12-21")).rejects.toThrow();
    await setHabitDone(habit.id, FRI, true);
    await expect(moveHabitDay(habit.id, FRI, SAT)).rejects.toThrow();
    expect(await db.habits.get(habit.id)).not.toHaveProperty("moves");
  });
});

describe("saveEventMovingHabit", () => {
  it("saves the form and takes the habit along", async () => {
    const habit = await academia();
    const event = await createEvent({
      title: "Academia",
      start: localDateTime(FRI, "18:00"),
      habitId: habit.id,
    });
    const result = await saveEventMovingHabit(
      event.id,
      { title: "Treino", start: localDateTime(SAT, "09:00") },
      habit.id,
      FRI,
      SAT,
    );
    expect(result.deleted).toBe(false);
    expect(await db.events.get(event.id)).toMatchObject({
      title: "Treino",
      start: localDateTime(SAT, "09:00"),
      habitMove: { from: FRI },
    });
    expect((await db.habits.get(habit.id))?.moves).toEqual([{ from: FRI, to: SAT }]);

    // Back to Friday: the move is gone from both.
    await saveEventMovingHabit(
      event.id,
      { start: localDateTime(FRI, "18:00") },
      habit.id,
      SAT,
      FRI,
    );
    expect(await db.events.get(event.id)).not.toHaveProperty("habitMove");
    expect(await db.habits.get(habit.id)).not.toHaveProperty("moves");
  });

  it("puts a series copy back into its series when it returns to its day", async () => {
    const habit = await academia();
    const series = await createEvent({
      title: "Academia",
      start: localDateTime("2026-12-14", "18:00"),
      repeat: { type: "weekly", interval: 1, days: [1, 2, 4, 5] },
      habitId: habit.id,
    });
    const { createdIds } = await moveHabitDay(habit.id, FRI, SAT);
    const copyId = createdIds[0]!;
    const result = await saveEventMovingHabit(
      copyId,
      { start: localDateTime(FRI, "18:00") },
      habit.id,
      SAT,
      FRI,
    );
    expect(result.deleted).toBe(true);
    expect(await db.events.get(copyId)).toBeUndefined();
    expect(await db.events.get(series.id)).not.toHaveProperty("skipDates");

    await undoHabitMove(result.snapshot);
    expect(await db.events.get(copyId)).toBeDefined();
    expect((await db.events.get(series.id))?.skipDates).toEqual([FRI]);
  });
});
