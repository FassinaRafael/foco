import { describe, expect, it } from "vitest";
import { normalizeLinkUrl, noteCardText, noteEditorHtml, notePlainText } from "./noteText";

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
