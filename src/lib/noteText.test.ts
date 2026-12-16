import { describe, expect, it } from "vitest";
import {
  highlightParts,
  normalizeLinkUrl,
  noteCardText,
  noteChecklistProgress,
  noteEditorHtml,
  notePlainText,
  noteSnippet,
} from "./noteText";

describe("notePlainText", () => {
  it("returns plain-text notes as they are", () => {
    expect(notePlainText({ content: "Dia 27: chegada\n<b>não é html</b>" })).toBe(
      "Dia 27: chegada\n<b>não é html</b>",
    );
  });

  it("turns rich notes into lines of text, without markup", () => {
    const html =
      "<h2>Plano</h2><p>Ler <strong>capítulo 3</strong> e <em>resumir</em></p>" +
      "<ul><li><p>item um</p></li><li><p>item dois</p></li></ul>" +
      "<pre><code>const x = 1;</code></pre><p></p>";
    expect(notePlainText({ content: html, format: "html" })).toBe(
      "Plano\nLer capítulo 3 e resumir\nitem um\nitem dois\nconst x = 1;",
    );
  });

  it("does not run scripts or keep their text", () => {
    const html = '<p>oi</p><img src="x" onerror="alert(1)"><script>alert(2)</script>';
    expect(notePlainText({ content: html, format: "html" })).toBe("oi");
  });

  it("is empty for an empty rich note", () => {
    expect(notePlainText({ content: "", format: "html" })).toBe("");
  });
});

describe("noteEditorHtml", () => {
  it("keeps rich notes", () => {
    expect(noteEditorHtml({ content: "<p><em>a</em></p>", format: "html" })).toBe(
      "<p><em>a</em></p>",
    );
  });

  it("turns each line of a plain-text note into an escaped paragraph", () => {
    expect(noteEditorHtml({ content: "a < b\n\nfim" })).toBe("<p>a &lt; b</p><p></p><p>fim</p>");
    expect(noteEditorHtml({ content: "" })).toBe("");
  });
});

describe("noteCardText", () => {
  it("keeps the title and the whole text as preview", () => {
    expect(noteCardText("Plano", "linha 1\nlinha 2")).toEqual({
      title: "Plano",
      preview: "linha 1\nlinha 2",
    });
  });

  it("uses the first line as title when the note has none", () => {
    expect(noteCardText("  ", "\nComprar pão\nleite\novos")).toEqual({
      title: "Comprar pão",
      preview: "leite\novos",
    });
  });

  it("falls back to 'Sem título' for an empty note", () => {
    expect(noteCardText("", "")).toEqual({ title: "Sem título", preview: "" });
  });
});

describe("normalizeLinkUrl", () => {
  it("adds https to an address without protocol", () => {
    expect(normalizeLinkUrl("  exemplo.com/a?b=1 ")).toBe("https://exemplo.com/a?b=1");
  });

  it("keeps http, https and mailto addresses", () => {
    expect(normalizeLinkUrl("http://site.org")).toBe("http://site.org");
    expect(normalizeLinkUrl("https://site.org/x")).toBe("https://site.org/x");
    expect(normalizeLinkUrl("mailto:eu@site.org")).toBe("mailto:eu@site.org");
  });

  it("reads a host with a port as an address, not a protocol", () => {
    expect(normalizeLinkUrl("localhost:3000")).toBe("https://localhost:3000");
    expect(normalizeLinkUrl("exemplo.com:8080/x")).toBe("https://exemplo.com:8080/x");
  });

  it("rejects other protocols, spaces and incomplete addresses", () => {
    expect(normalizeLinkUrl("javascript:alert(1)")).toBeNull();
    expect(normalizeLinkUrl("data:text/html,oi")).toBeNull();
    expect(normalizeLinkUrl("ftp://site.org")).toBeNull();
    expect(normalizeLinkUrl("site org")).toBeNull();
    expect(normalizeLinkUrl("palavra")).toBeNull();
    expect(normalizeLinkUrl("mailto:ninguem")).toBeNull();
    expect(normalizeLinkUrl("")).toBeNull();
  });
});

describe("noteChecklistProgress", () => {
  it("counts checked and total task items", () => {
    const html =
      '<ul data-type="taskList">' +
      '<li data-type="taskItem" data-checked="true"><p>pão</p></li>' +
      '<li data-type="taskItem" data-checked="false"><p>leite</p>' +
      '<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>integral</p></li></ul>' +
      "</li></ul>";
    expect(noteChecklistProgress({ content: html, format: "html" })).toEqual({ done: 2, total: 3 });
  });

  it("is null without task lists or for plain-text notes", () => {
    expect(
      noteChecklistProgress({ content: "<ul><li><p>a</p></li></ul>", format: "html" }),
    ).toBeNull();
    expect(noteChecklistProgress({ content: 'data-type="taskItem"' })).toBeNull();
  });
});

describe("noteSnippet", () => {
  const text = "Primeira linha da nota\nSegunda linha bem comprida com a palavra estrela no meio";

  it("keeps the text when the match is near the start or there is none", () => {
    expect(noteSnippet(text, "linha")).toBe(text);
    expect(noteSnippet(text, "lua")).toBe(text);
    expect(noteSnippet(text, "  ")).toBe(text);
  });

  it("starts at a word shortly before a later match", () => {
    expect(noteSnippet(text, "ESTRELA")).toBe("…bem comprida com a palavra estrela no meio");
  });
});

describe("highlightParts", () => {
  it("marks every match, case ignored", () => {
    expect(highlightParts("Casa e casamento", "casa")).toEqual([
      { text: "Casa", match: true },
      { text: " e ", match: false },
      { text: "casa", match: true },
      { text: "mento", match: false },
    ]);
  });

  it("returns the whole text without a query", () => {
    expect(highlightParts("texto", "")).toEqual([{ text: "texto", match: false }]);
    expect(highlightParts("", "")).toEqual([]);
  });
});
