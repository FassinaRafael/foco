/// <reference types="node" />
// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("./moments.css", import.meta.url), "utf8");
const index = readFileSync(new URL("./index.css", import.meta.url), "utf8");

/** Body of the first top-level rule whose selector starts with `selector`. */
function ruleBody(source: string, selector: string): string {
  const start = source.indexOf(`${selector} {`);
  if (start < 0) return "";
  const open = source.indexOf("{", start);
  return source.slice(open + 1, source.indexOf("}", open));
}

/** Milliseconds of each animation/transition item: [duration, delay?]. */
function times(value: string): number[][] {
  return value
    .split(/,(?![^(]*\))/)
    .map((item) => [...item.matchAll(/(\d+)ms/g)].map((match) => Number(match[1])));
}

const reducedBlock =
  /@media \(prefers-reduced-motion: reduce\) \{([\s\S]*)\}\s*$/.exec(css)?.[1] ?? "";
const momentClasses = [...new Set([...css.matchAll(/^\.(moment-[a-z-]+)/gm)].map((m) => m[1]))];

describe("moments", () => {
  it("are imported by index.css", () => {
    expect(index).toContain('@import "./moments.css";');
  });

  it.each(momentClasses)("%s moves for at most 420 ms", (className) => {
    const body = ruleBody(css, `.${className!}`);
    const values = [...body.matchAll(/(?:animation|transition):\s*([^;]+);/g)].map((m) => m[1]!);
    for (const value of values) {
      for (const [duration] of times(value)) {
        if (duration === undefined) continue;
        expect(duration).toBeGreaterThanOrEqual(150);
        expect(duration).toBeLessThanOrEqual(420);
      }
    }
  });

  it.each(momentClasses.filter((name) => name !== "moment-burst" && name !== "moment-strike-on"))(
    "%s stops under reduced motion",
    (className) => {
      expect(reducedBlock).toMatch(new RegExp(`\\.${className!}\\b`));
    },
  );

  it("hides the ripple and the burst under reduced motion", () => {
    expect(reducedBlock).toMatch(/\.moment-ripple,[\s\S]*\.moment-burst \{\s*display: none;/);
  });

  it("keeps the +1 within the moment limit", () => {
    const body = ruleBody(index, ".animate-bump");
    const value = /animation:\s*([^;]+);/.exec(body)?.[1] ?? "";
    for (const [duration] of times(value)) expect(duration).toBeLessThanOrEqual(420);
  });
});
