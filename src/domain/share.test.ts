import { describe, expect, it } from "vitest";
import { isSharedEmpty, parseSharedContent, sharedNoteHtml, sharedTaskNotes } from "./share";

describe("parseSharedContent", () => {
  it("uses the shared title and link", () => {
    expect(
      parseSharedContent({ title: "Artigo", text: "Vale ler", url: "https://site.com/a" }),
    ).toEqual({ title: "Artigo", text: "Vale ler", link: "https://site.com/a" });
  });

  it("takes the link out of the text when the app sends it there", () => {
    expect(parseSharedContent({ text: "Olha isso https://www.youtube.com/watch?v=1." })).toEqual({
      title: "Olha isso.",
      text: "Olha isso.",
      link: "https://www.youtube.com/watch?v=1",
    });
  });

  it("falls back to the link's site for the title", () => {
    expect(parseSharedContent({ url: "https://www.exemplo.com.br/x" })).toEqual({
      title: "exemplo.com.br",
      text: "",
      link: "https://www.exemplo.com.br/x",
    });
  });

  it("uses the first line of the text, cut when long", () => {
    const long = "a".repeat(200);
    const parsed = parseSharedContent({ text: `${long}\nresto` });
    expect(parsed.title).toHaveLength(120);
    expect(parsed.title.endsWith("…")).toBe(true);
    expect(parsed.link).toBeUndefined();
  });

  it("ignores links that are not http", () => {
    expect(parseSharedContent({ url: "javascript:alert(1)", text: "oi" })).toEqual({
      title: "oi",
      text: "oi",
    });
  });

  it("knows when nothing arrived", () => {
    expect(isSharedEmpty(parseSharedContent({}))).toBe(true);
    expect(isSharedEmpty(parseSharedContent({ text: "  " }))).toBe(true);
  });
});

describe("saving what was shared", () => {
  const content = parseSharedContent({
    title: "Receita",
    text: "Bolo de <milho>\nSem glúten",
    url: "https://receitas.com/bolo?a=1&b=2",
  });

  it("puts the text and the link in the task's notes", () => {
    expect(sharedTaskNotes(content, "Receita")).toBe(
      "Bolo de <milho>\nSem glúten\n\nhttps://receitas.com/bolo?a=1&b=2",
    );
  });

  it("does not repeat a text that became the title", () => {
    const onlyText = parseSharedContent({ text: "Ligar para o banco" });
    expect(sharedTaskNotes(onlyText, onlyText.title)).toBe("");
    expect(sharedNoteHtml(onlyText, onlyText.title)).toBe("");
  });

  it("writes the note as escaped paragraphs and a link", () => {
    expect(sharedNoteHtml(content, "Receita")).toBe(
      '<p>Bolo de &lt;milho&gt;</p><p>Sem glúten</p><p><a href="https://receitas.com/bolo?a=1&amp;b=2">https://receitas.com/bolo?a=1&amp;b=2</a></p>',
    );
  });
});
