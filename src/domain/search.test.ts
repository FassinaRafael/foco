import { describe, expect, it } from "vitest";
import type { Project, Task } from "../data/types";
import {
  buildSearchItems,
  foldText,
  highlightMatches,
  matchSnippet,
  searchItems,
  searchTerms,
  type SearchItem,
} from "./search";

function item(fields: Partial<SearchItem> & Pick<SearchItem, "id" | "title">): SearchItem {
  return { kind: "task", body: "", rank: 0, ...fields };
}

const STAMP = "2026-12-10T12:00:00.000Z";

describe("foldText and searchTerms", () => {
  it("ignores accents and case", () => {
    expect(foldText("Reunião ÀS Três")).toBe("reuniao as tres");
    expect(searchTerms("  Reunião   Ana ")).toEqual(["reuniao", "ana"]);
    expect(searchTerms("   ")).toEqual([]);
  });
});

describe("searchItems", () => {
  const items: SearchItem[] = [
    item({ id: "t1", title: "Pagar boleto" }),
    item({ id: "t2", title: "Comprar pão", body: "boleto do condomínio" }),
    item({ id: "t3", title: "Boleto da luz", rank: 1 }),
    item({ id: "n1", kind: "note", title: "Ideias", body: "Pagar o boleto antes" }),
    item({ id: "h1", kind: "habit", title: "Ler" }),
  ];

  it("finds items with every word, in title or body, grouped by kind", () => {
    const groups = searchItems(items, "boleto");
    expect(groups.map((group) => group.kind)).toEqual(["task", "note"]);
    // Title matches first, then rank, then title; the body-only match last.
    expect(groups[0]?.items.map((found) => found.id)).toEqual(["t1", "t3", "t2"]);
  });

  it("needs all the words, in any order and without accents", () => {
    expect(searchItems(items, "condominio PAO").flatMap((group) => group.items)).toEqual([
      items[1],
    ]);
    expect(searchItems(items, "boleto inexistente")).toEqual([]);
  });

  it("returns nothing for an empty query", () => {
    expect(searchItems(items, " ")).toEqual([]);
  });
});

describe("buildSearchItems", () => {
  it("covers every kind and ranks done tasks and archived projects lower", () => {
    const task: Task = {
      id: "t",
      title: "Treino",
      notes: "perna",
      priority: "medium",
      done: true,
      createdAt: STAMP,
      updatedAt: STAMP,
    };
    const project: Project = {
      id: "p",
      name: "TCC",
      area: "faculdade",
      status: "archived",
      description: "Monografia",
    } as Project;
    const built = buildSearchItems({
      tasks: [task],
      notes: [{ id: "n", title: "Lista", text: "arroz" }],
      projects: [project],
      events: [{ id: "e", title: "Dentista", start: STAMP, source: "local" }],
      habits: [{ id: "h", name: "Água" } as never],
    });
    expect(built).toEqual([
      { kind: "task", id: "t", title: "Treino", body: "perna", rank: 1 },
      { kind: "note", id: "n", title: "Lista", body: "arroz", rank: 0 },
      { kind: "project", id: "p", title: "TCC", body: "Monografia", rank: 1 },
      { kind: "event", id: "e", title: "Dentista", body: "", rank: 0 },
      { kind: "habit", id: "h", title: "Água", body: "", rank: 0 },
    ]);
  });
});

describe("highlightMatches", () => {
  it("marks every word found, keeping the original accents", () => {
    expect(highlightMatches("Reunião com Ana", "reuniao ana")).toEqual([
      { text: "Reunião", match: true },
      { text: " com ", match: false },
      { text: "Ana", match: true },
    ]);
  });

  it("returns the text unmarked without a match", () => {
    expect(highlightMatches("Ler", "água")).toEqual([{ text: "Ler", match: false }]);
    expect(highlightMatches("", "x")).toEqual([]);
  });
});

describe("matchSnippet", () => {
  it("cuts the text a little before the first match, on one line", () => {
    const text = `${"palavra ".repeat(10)}\nachei a reunião aqui`;
    const snippet = matchSnippet(text, "reuniao");
    expect(snippet.startsWith("…")).toBe(true);
    expect(snippet).toContain("reunião aqui");
    expect(snippet).not.toContain("\n");
  });

  it("keeps short texts whole", () => {
    expect(matchSnippet("Comprar pão", "pao")).toBe("Comprar pão");
  });
});
