// @vitest-environment node
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const API_DIR = join(import.meta.dirname, "..");

/** Value imports from npm packages in the deployed entry points (api/*.ts). */
function packageImports(): Array<{ file: string; pkg: string; names: string[] }> {
  const found: Array<{ file: string; pkg: string; names: string[] }> = [];
  for (const file of readdirSync(API_DIR).filter((name) => name.endsWith(".ts"))) {
    const source = readFileSync(join(API_DIR, file), "utf8");
    for (const match of source.matchAll(/^import (?!type )(.+?) from "([^".][^"]*)";$/gms)) {
      const clause = match[1]!.trim();
      const names: string[] = [];
      const named = /\{([^}]*)\}/.exec(clause);
      if (named) {
        for (const part of named[1]!.split(",")) {
          const name = part
            .trim()
            .split(/\s+as\s+/)[0]!
            .trim();
          if (name && !name.startsWith("type ")) names.push(name);
        }
      }
      const defaultName = clause
        .replace(/\{[^}]*\}/, "")
        .replace(/,\s*$/, "")
        .trim();
      if (defaultName && !defaultName.startsWith("*")) names.push("default");
      found.push({ file, pkg: match[2]!, names });
    }
  }
  return found;
}

describe("api entry points", () => {
  /*
   * Vitest smooths over ESM/CommonJS differences, but Vercel runs plain Node ESM. Check each
   * imported name with a real Node process (web-push 4 has no default export, while its
   * @types still declare one).
   */
  it("import only names their packages really export under Node ESM", () => {
    const imports = packageImports();
    expect(imports.length).toBeGreaterThan(0);
    const script = `
      const imports = ${JSON.stringify(imports)};
      const missing = [];
      for (const { file, pkg, names } of imports) {
        const ns = await import(pkg);
        for (const name of names) if (!(name in ns)) missing.push(file + ": " + pkg + "." + name);
      }
      console.log(JSON.stringify(missing));
    `;
    const output = execFileSync(process.execPath, ["--input-type=module", "-e", script], {
      cwd: API_DIR,
      encoding: "utf8",
    });
    expect(JSON.parse(output)).toEqual([]);
  });

  it("GET reports a missing VAPID key instead of crashing", async () => {
    const { GET } = await import("../reminders.js");
    const previous = process.env.VAPID_PUBLIC_KEY;
    delete process.env.VAPID_PUBLIC_KEY;
    try {
      expect(GET().status).toBe(503);
    } finally {
      if (previous !== undefined) process.env.VAPID_PUBLIC_KEY = previous;
    }
  });
});
