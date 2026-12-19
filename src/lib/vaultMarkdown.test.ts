import { describe, expect, it } from "vitest";
import { noteToMarkdown } from "./vaultMarkdown";

function md(html: string, tasks?: Parameters<typeof noteToMarkdown>[1]) {
  return noteToMarkdown({ content: html, format: "html" }, tasks);
}

describe("noteToMarkdown", () => {
  it("keeps plain-text notes as they are", () => {
    expect(noteToMarkdown({ content: "  linha 1\nlinha 2 \n" })).toBe("linha 1\nlinha 2");
  });

  it("turns paragraphs and inline marks into Markdown", () => {
    expect(
      md(
        "<p>Um <strong>forte</strong>, <em>leve</em>, <s>riscado</s> e <code>x()</code>.</p><p>Dois</p>",
      ),
    ).toBe("Um **forte**, *leve*, ~~riscado~~ e `x()`.\n\nDois");
  });

  it("keeps spaces outside the markers", () => {
    expect(md("<p>a<strong> b </strong>c</p>")).toBe("a **b** c");
  });

  it("puts the note's headings one level below the title", () => {
    expect(md("<h1>Grande</h1><h2>Média</h2><h3>Pequena</h3>")).toBe(
      "## Grande\n\n### Média\n\n#### Pequena",
    );
  });

  it("keeps only safe links", () => {
    expect(
      md('<p><a href="https://ex.com/a b">site</a> e <a href="javascript:x">ruim</a></p>'),
    ).toBe("[site](https://ex.com/a%20b) e ruim");
    expect(md('<p><a href="https://ex.com">https://ex.com</a></p>')).toBe("https://ex.com");
  });

  it("writes bullet and numbered lists, nested ones indented", () => {
    expect(
      md(
        "<ul><li><p>a</p><ul><li><p>a1</p></li></ul></li><li><p>b</p></li></ul><ol><li><p>um</p></li><li><p>dois</p></li></ol>",
      ),
    ).toBe("- a\n  - a1\n- b\n\n1. um\n2. dois");
  });

  it("writes checklists with the linked task's date and priority", () => {
    const tasks = new Map([
      ["t1", { dueDate: "2026-12-20", priority: "high" as const }],
      ["t2", { priority: "low" as const }],
    ]);
    const html =
      '<ul data-type="taskList">' +
      '<li data-type="taskItem" data-checked="false" data-task-id="t1"><label><input type="checkbox"></label><div><p>Ligar</p></div></li>' +
      '<li data-type="taskItem" data-checked="true" data-task-id="t2"><p>Feito</p></li>' +
      '<li data-type="taskItem" data-checked="false"><p>Solta</p></li>' +
      "</ul>";
    expect(md(html, { tasks })).toBe(
      "- [ ] Ligar [due:: 2026-12-20] [priority:: high]\n- [x] Feito [priority:: low]\n- [ ] Solta",
    );
  });

  it("writes quotes, code and rules", () => {
    expect(
      md("<blockquote><p>dito</p><p>mais</p></blockquote><pre><code>let a = 1;\n</code></pre><hr>"),
    ).toBe("> dito\n>\n> mais\n\n```\nlet a = 1;\n```\n\n---");
  });

  it("keeps line breaks inside a paragraph", () => {
    expect(md("<p>um<br>dois</p>")).toBe("um\ndois");
  });

  it("is empty for an empty note", () => {
    expect(md("<p></p>")).toBe("");
  });
});
