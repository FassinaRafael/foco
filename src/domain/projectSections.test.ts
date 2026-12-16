import { describe, expect, it } from "vitest";
import type { ProjectSection } from "../data/types";
import {
  cleanSectionName,
  groupTasksBySection,
  moveSection,
  validSectionId,
} from "./projectSections";

const sections: ProjectSection[] = [
  { id: "s1", name: "Pesquisa" },
  { id: "s2", name: "Entrega" },
];

describe("groupTasksBySection", () => {
  it("keeps everything in one group without sections", () => {
    const tasks = [{ id: "a" }, { id: "b", sectionId: "gone" }];
    expect(groupTasksBySection(undefined, tasks)).toEqual([{ tasks }]);
    expect(groupTasksBySection([], [])).toEqual([{ tasks: [] }]);
  });

  it("puts loose tasks first, then sections in order, keeping task order", () => {
    const tasks = [
      { id: "a", sectionId: "s2" },
      { id: "b" },
      { id: "c", sectionId: "s1" },
      { id: "d", sectionId: "s2" },
      { id: "e", sectionId: "deleted" },
    ];
    expect(groupTasksBySection(sections, tasks)).toEqual([
      { tasks: [{ id: "b" }, { id: "e", sectionId: "deleted" }] },
      { section: sections[0], tasks: [{ id: "c", sectionId: "s1" }] },
      {
        section: sections[1],
        tasks: [
          { id: "a", sectionId: "s2" },
          { id: "d", sectionId: "s2" },
        ],
      },
    ]);
  });

  it("keeps empty sections and drops an empty loose group", () => {
    expect(groupTasksBySection(sections, [{ id: "a", sectionId: "s1" }])).toEqual([
      { section: sections[0], tasks: [{ id: "a", sectionId: "s1" }] },
      { section: sections[1], tasks: [] },
    ]);
  });
});

describe("moveSection", () => {
  const three = [...sections, { id: "s3", name: "Revisão" }];

  it("moves up and down", () => {
    expect(moveSection(three, "s2", -1).map((s) => s.id)).toEqual(["s2", "s1", "s3"]);
    expect(moveSection(three, "s2", 1).map((s) => s.id)).toEqual(["s1", "s3", "s2"]);
  });

  it("leaves the order at the edges and for unknown ids", () => {
    expect(moveSection(three, "s1", -1).map((s) => s.id)).toEqual(["s1", "s2", "s3"]);
    expect(moveSection(three, "s3", 1).map((s) => s.id)).toEqual(["s1", "s2", "s3"]);
    expect(moveSection(three, "x", 1).map((s) => s.id)).toEqual(["s1", "s2", "s3"]);
  });

  it("does not change the input", () => {
    moveSection(three, "s2", -1);
    expect(three.map((s) => s.id)).toEqual(["s1", "s2", "s3"]);
  });
});

describe("cleanSectionName", () => {
  it("trims and collapses spaces", () => {
    expect(cleanSectionName("  Entrega   final ")).toBe("Entrega final");
  });

  it("returns undefined for blank names", () => {
    expect(cleanSectionName("   ")).toBeUndefined();
  });
});

describe("validSectionId", () => {
  it("keeps only a section of the project", () => {
    expect(validSectionId(sections, "s1")).toBe("s1");
    expect(validSectionId(sections, "x")).toBeUndefined();
    expect(validSectionId(undefined, "s1")).toBeUndefined();
    expect(validSectionId(sections, undefined)).toBeUndefined();
  });
});
