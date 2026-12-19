import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "./db";
import type { Note } from "./types";
import { countPending, refreshVaultLink, sendVaultUpdate, syncVault } from "./vaultSync";
import { getVaultLink } from "./repositories/vaultLinksRepo";
import { decodeBase64, encodeBase64 } from "../lib/githubVault";

const VAULT = { repo: "rafa/vault", token: "tok" };
const LINKED = "2026-12-19T12:00:00.000Z";

/** A tiny GitHub that keeps files in memory, with a new sha on each write. */
class FakeGitHub {
  files = new Map<string, { sha: string; content: string }>();
  puts: string[] = [];
  private next = 1;
  offline = false;

  set(path: string, content: string) {
    this.files.set(path, { sha: `x${this.next++}`, content });
  }

  read(path: string) {
    return this.files.get(path)?.content;
  }

  fetch: typeof fetch = async (input, init) => {
    if (this.offline) throw new TypeError("Failed to fetch");
    const url = String(input);
    const prefix = "https://api.github.com/repos/rafa/vault/contents/";
    const path = decodeURIComponent(url.slice(prefix.length));
    const file = this.files.get(path);
    if (init?.method === "PUT") {
      const body = JSON.parse(init.body as string) as { content: string; sha?: string };
      if ((file && body.sha !== file.sha) || (!file && body.sha)) {
        return new Response("{}", { status: 409 });
      }
      const sha = `s${this.next++}`;
      this.files.set(path, { sha, content: decodeBase64(body.content) });
      this.puts.push(path);
      return new Response(JSON.stringify({ content: { sha } }), { status: 200 });
    }
    if (!file) return new Response("{}", { status: 404 });
    return new Response(
      JSON.stringify({ type: "file", sha: file.sha, content: encodeBase64(file.content) }),
      { status: 200 },
    );
  };
}

let github: FakeGitHub;

beforeEach(async () => {
  await db.delete();
  await db.open();
  github = new FakeGitHub();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-19T13:00:00.000Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

async function addNote(fields: Partial<Note> = {}): Promise<Note> {
  const note: Note = {
    id: "n1",
    title: "Ideias",
    content: "<p>Primeira</p>",
    format: "html",
    pinned: false,
    createdAt: "2026-12-19T12:30:00.000Z",
    updatedAt: "2026-12-19T12:30:00.000Z",
    ...fields,
  };
  await db.notes.put(note);
  return note;
}

const sync = () => syncVault(VAULT, LINKED, { fetchImpl: github.fetch });

describe("syncVault", () => {
  it("sends a new note to the Inbox and remembers where it went", async () => {
    await addNote();
    expect(await sync()).toEqual({ sent: 1, failed: 0 });
    expect(github.read("01_Inbox/Ideias.md")).toContain("foco_id: n1");
    expect(github.read("01_Inbox/Ideias.md")).toContain("# Ideias\n\nPrimeira");
    expect(await getVaultLink("n1")).toMatchObject({ path: "01_Inbox/Ideias.md", state: "synced" });
    // Nothing changed: nothing is sent again.
    expect(await sync()).toEqual({ sent: 0, failed: 0 });
  });

  it("skips old, private and trashed notes", async () => {
    await addNote({ id: "old", updatedAt: "2026-12-18T10:00:00.000Z" });
    await addNote({ id: "secret", title: "Banco", content: "<p>senha #private</p>" });
    await addNote({ id: "trash", deletedAt: "2026-12-19T12:40:00.000Z" });
    expect(await sync()).toEqual({ sent: 0, failed: 0 });
    expect(github.files.size).toBe(0);
  });

  it("does not take a name that belongs to another file", async () => {
    github.set("01_Inbox/Ideias.md", "# Minha nota");
    await addNote();
    await sync();
    expect(github.read("01_Inbox/Ideias.md")).toBe("# Minha nota");
    expect(github.read("01_Inbox/Ideias (foco).md")).toContain("foco_id: n1");
  });

  it("rewrites the file while it is untouched in the Inbox", async () => {
    await addNote();
    await sync();
    await addNote({ content: "<p>Segunda</p>", updatedAt: "2026-12-19T12:50:00.000Z" });
    await sync();
    expect(github.read("01_Inbox/Ideias.md")).toContain("Segunda");
    expect(github.puts).toHaveLength(2);
  });

  it("stops touching a file that changed or left the Inbox", async () => {
    await addNote();
    await sync();
    github.set("01_Inbox/Ideias.md", "curada");
    await addNote({ content: "<p>Segunda</p>", updatedAt: "2026-12-19T12:50:00.000Z" });
    await sync();
    expect(github.read("01_Inbox/Ideias.md")).toBe("curada");
    expect((await getVaultLink("n1"))?.state).toBe("detached");
  });

  it("fills only the foco's block in the day's journal", async () => {
    github.set(
      "05_Journal/2026-12-19.md",
      "# 2026-12-19\n\nmeu log\n\n%% foco:início %%\nvelho\n%% foco:fim %%\n\nfim\n",
    );
    await db.tasks.put({
      id: "t1",
      title: "Ler artigo",
      priority: "medium",
      done: true,
      doneAt: "2026-12-19T12:10:00.000Z",
      createdAt: LINKED,
      updatedAt: LINKED,
    });
    await addNote({ id: "d1", title: "", content: "<p>Dia bom</p>", day: "2026-12-19" });
    await sync();
    expect(github.read("05_Journal/2026-12-19.md")).toBe(
      "# 2026-12-19\n\nmeu log\n\n%% foco:início %%\nDia bom\n\n### Feito no dia\n- [x] Ler artigo\n%% foco:fim %%\n\nfim\n",
    );
    expect(await sync()).toEqual({ sent: 0, failed: 0 });
  });

  it("creates the day's journal file when it is missing", async () => {
    await addNote({ id: "d1", title: "", content: "<p>Dia bom</p>", day: "2026-12-19" });
    await sync();
    const file = github.read("05_Journal/2026-12-19.md") ?? "";
    expect(file).toContain("type: daily");
    expect(file).toContain("## Do foco\n\n%% foco:início %%\nDia bom\n%% foco:fim %%");
  });

  it("counts a note GitHub refused and goes on with the others", async () => {
    await addNote({ id: "a", title: "Recusada", updatedAt: "2026-12-19T12:30:00.000Z" });
    await addNote({ id: "b", title: "Aceita", updatedAt: "2026-12-19T12:31:00.000Z" });
    const real = github.fetch;
    const refusing: typeof fetch = async (input, init) =>
      init?.method === "PUT" && String(input).includes("Recusada")
        ? new Response("{}", { status: 400 })
        : real(input, init);
    expect(await syncVault(VAULT, LINKED, { fetchImpl: refusing })).toEqual({
      sent: 1,
      failed: 1,
      failure: "O GitHub respondeu 400.",
    });
    expect(github.read("01_Inbox/Aceita.md")).toContain("foco_id: b");
  });

  it("throws when there is no internet, and sends later", async () => {
    await addNote();
    github.offline = true;
    await expect(sync()).rejects.toMatchObject({ kind: "network" });
    github.offline = false;
    expect(await sync()).toEqual({ sent: 1, failed: 0 });
  });
});

describe("countPending", () => {
  it("counts the notes still to send", async () => {
    const note = await addNote();
    expect(countPending([note], new Map(), LINKED)).toBe(1);
    await sync();
    const link = await getVaultLink("n1");
    expect(countPending([note], new Map([["n1", link!]]), LINKED)).toBe(0);
  });
});

describe("sendVaultUpdate", () => {
  async function curated() {
    await addNote();
    await sync();
    github.files.delete("01_Inbox/Ideias.md"); // the curator moved it out of the Inbox
    await addNote({
      content: "<p>Primeira</p><p>Nova ideia</p>",
      updatedAt: "2026-12-19T12:50:00.000Z",
    });
    await sync();
  }

  it("writes an update file with what changed", async () => {
    await curated();
    await sendVaultUpdate(VAULT, "n1", { fetchImpl: github.fetch });
    const file = github.read("01_Inbox/Atualização - Ideias.md") ?? "";
    expect(file).toContain('foco_atualiza: "[[Ideias]]"');
    expect(file).toContain("## O que mudou\n- Novo: Nova ideia");
    expect((await getVaultLink("n1"))?.update?.path).toBe("01_Inbox/Atualização - Ideias.md");
  });

  it("rewrites the pending update, then starts a new one once it is used", async () => {
    await curated();
    await sendVaultUpdate(VAULT, "n1", { fetchImpl: github.fetch });
    await addNote({
      content: "<p>Primeira</p><p>Nova ideia</p><p>Outra</p>",
      updatedAt: "2026-12-19T12:55:00.000Z",
    });
    await sendVaultUpdate(VAULT, "n1", { fetchImpl: github.fetch });
    const file = github.read("01_Inbox/Atualização - Ideias.md") ?? "";
    expect(file).toContain("- Novo: Nova ideia\n- Novo: Outra");

    github.files.delete("01_Inbox/Atualização - Ideias.md"); // curated
    await refreshVaultLink(VAULT, "n1", { fetchImpl: github.fetch });
    expect((await getVaultLink("n1"))?.update).toBeUndefined();
    await addNote({
      content: "<p>Primeira</p><p>Nova ideia</p><p>Outra</p><p>Mais</p>",
      updatedAt: "2026-12-19T12:58:00.000Z",
    });
    await sendVaultUpdate(VAULT, "n1", { fetchImpl: github.fetch });
    const next = github.read("01_Inbox/Atualização - Ideias.md") ?? "";
    expect(next).toContain("## O que mudou\n- Novo: Mais\n");
  });

  it("does nothing while the note's own file is still the foco's", async () => {
    await addNote();
    await sync();
    await sendVaultUpdate(VAULT, "n1", { fetchImpl: github.fetch });
    expect(github.puts).toHaveLength(1);
  });
});

describe("refreshVaultLink", () => {
  it("detaches a note edited in Obsidian", async () => {
    await addNote();
    await sync();
    github.set("01_Inbox/Ideias.md", "editada");
    await refreshVaultLink(VAULT, "n1", { fetchImpl: github.fetch });
    expect((await getVaultLink("n1"))?.state).toBe("detached");
  });
});
