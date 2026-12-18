import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FitTimeline, type FitTimelineItem } from "./FitTimeline";

const BASE: FitTimelineItem[] = [
  { key: "a", kind: "task", time: "14:00–14:30", title: "Ler", detail: "30 min" },
  { key: "b", kind: "task", time: "15:00–15:30", title: "Lista", detail: "30 min" },
];

function renderTimeline(items: FitTimelineItem[]) {
  return <FitTimeline items={items} onToggle={vi.fn()} options={[]} onOption={vi.fn()} />;
}

describe("FitTimeline", () => {
  it("shows the first plan without moving anything", () => {
    render(renderTimeline(BASE));
    expect(document.querySelector(".animate-time-moved")).toBeNull();
  });

  it("brings in again only the times that changed", () => {
    const { rerender } = render(renderTimeline(BASE));
    rerender(renderTimeline([BASE[0]!, { ...BASE[1]!, time: "16:00–16:30" }]));
    expect(screen.getByText("16:00–16:30")).toHaveClass("animate-time-moved");
    expect(screen.getByText("14:00–14:30")).not.toHaveClass("animate-time-moved");
  });
});
