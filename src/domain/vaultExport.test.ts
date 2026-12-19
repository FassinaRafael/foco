import { describe, expect, it } from "vitest";
import {
  CHANGE_LINES_MAX,
  FOCO_BLOCK_END,
  FOCO_BLOCK_START,
  buildDayBlock,
  buildInboxNote,
  buildJournalFile,
  buildUpdateNote,
  changeSummary,
  commitMessage,
  fileNameOfPath,
  focoIdOf,
  inboxPath,
  isPrivateNote,
  journalPath,
  needsAutoSend,
  projectTag,
  replaceFocoBlock,
  updateFileName,
  vaultFileName,
  vaultNameAttempt,
  vaultNoteStatus,
  type VaultLinkInfo,
  type VaultNoteInfo,
} from "./vaultExport";

// Tests run with TZ=America/Sao_Paulo (UTC−3).
const CREATED = "2026-12-19T17:32:00.000Z"; // 14:32 local

describe("vaultFileName", () => {
  it("keeps a plain title", () => {
    expect(vaultFileName("Ideias para o TCC", CREATED)).toBe("Ideias para o TCC");
  });

  it("drops the characters Obsidian refuses", () => {
    expect(vaultFileName('Reunião: plano/meta? #1 [v2] "ok" a|b ^x *y* <z>', CREATED)).toBe(
      "Reunião plano meta 1 v2 ok a b x y z",
    );
  });

  it("caps the name at 80 letters", () => {
    const name = vaultFileName("á".repeat(120), CREATED);
    expect(Array.from(name)).toHaveLength(80);
  });

  it("drops dots and spaces at the end", () => {
    expect(vaultFileName("Fim...  ", CREATED)).toBe("Fim");
  });

  it("names a note with no title from when it was created", () => {
    expect(vaultFileName("   ", CREATED)).toBe("Nota do foco 2026-12-19 1432");
    expect(vaultFileName("???", CREATED)).toBe("Nota do foco 2026-12-19 1432");
  });
});

describe("paths", () => {
  it("builds the Inbox, journal and update names", () => {
    expect(inboxPath("Ideias")).toBe("01_Inbox/Ideias.md");
    expect(journalPath("2026-12-19")).toBe("05_Journal/2026-12-19.md");
    expect(updateFileName("Ideias")).toBe("Atualização - Ideias");
    expect(fileNameOfPath("01_Inbox/Ideias (foco).md")).toBe("Ideias (foco)");
  });

  it("adds (foco) when the name is taken", () => {
    expect(vaultNameAttempt("Ideias", 0)).toBe("Ideias");
    expect(vaultNameAttempt("Ideias", 1)).toBe("Ideias (foco)");
    expect(vaultNameAttempt("Ideias", 2)).toBe("Ideias (foco 2)");
  });
});

describe("projectTag", () => {
  it("makes a kebab-case tag without accents", () => {
    expect(projectTag("Finance Quest")).toBe("proj/finance-quest");
    expect(projectTag("Quadra Fácil")).toBe("proj/quadra-facil");
    expect(projectTag("MedFlow")).toBe("proj/medflow");
    expect(projectTag("  TCC / 2027 ")).toBe("proj/tcc-2027");
  });

  it("returns nothing for a name with no letters", () => {
    expect(projectTag("🎯")).toBeUndefined();
  });
});

describe("isPrivateNote", () => {
  it("finds #private as a tag", () => {
    expect(isPrivateNote("conta do banco #private")).toBe(true);
    expect(isPrivateNote("#Private no começo")).toBe(true);
  });

  it("ignores other tags and words", () => {
    expect(isPrivateNote("#privateer e #private-ish")).toBe(false);
    expect(isPrivateNote("nada privado aqui")).toBe(false);
    expect(isPrivateNote("abc#private")).toBe(false);
  });
});

describe("buildInboxNote", () => {
  it("writes the frontmatter, the title and the text", () => {
    expect(
      buildInboxNote({
        focoId: "n1",
        heading: "Ideias",
        body: "Primeira linha\n\n- [ ] Ligar",
        projectTag: "proj/medflow",
      }),
    ).toBe(
      [
        "---",
        "foco_id: n1",
        "type: fleeting",
        "status: draft",
        "tags:",
        "  - proj/medflow",
        "---",
        "# Ideias",
        "",
        "Primeira linha",
        "",
        "- [ ] Ligar",
        "",
      ].join("\n"),
    );
  });

  it("leaves out the tags without a project", () => {
    const file = buildInboxNote({ focoId: "n1", heading: "Ideias", body: "" });
    expect(file).not.toContain("tags:");
    expect(file.endsWith("# Ideias\n")).toBe(true);
    expect(focoIdOf(file)).toBe("n1");
  });
});

describe("focoIdOf", () => {
  it("reads the id from the frontmatter only", () => {
    expect(focoIdOf('---\ntitle: x\nfoco_id: "abc"\n---\n# x')).toBe("abc");
    expect(focoIdOf("# x\nfoco_id: abc")).toBeUndefined();
    expect(focoIdOf("---\ntitle: x\n---\n")).toBeUndefined();
  });
});

describe("buildUpdateNote", () => {
  it("points to the note and keeps the whole new text", () => {
    const file = buildUpdateNote({
      focoId: "n1",
      heading: "Ideias",
      body: "Texto novo",
      target: "Ideias",
      changes: ["- Novo: Texto novo"],
    });
    expect(file).toContain('foco_atualiza: "[[Ideias]]"');
    expect(file).toContain("# Atualização - Ideias\n\n## O que mudou\n- Novo: Texto novo");
    expect(file).toContain("## Versão atual\n\n# Ideias\n\nTexto novo\n");
    expect(focoIdOf(file)).toBe("n1");
  });
});

describe("changeSummary", () => {
  it("lists new and removed lines", () => {
    expect(changeSummary("a\nb\nc", "a\nc\nd")).toEqual(["- Novo: d", "- Saiu: b"]);
  });

  it("says when nothing changed in the text", () => {
    expect(changeSummary("a\n\nb", "a\nb\n")).toEqual(["- Nenhuma mudança no texto."]);
  });

  it("caps the list", () => {
    const after = Array.from({ length: 12 }, (_, i) => `linha ${i}`).join("\n");
    const lines = changeSummary("", after);
    expect(lines).toHaveLength(CHANGE_LINES_MAX);
    expect(lines.at(-1)).toBe("- …e mais 5 mudanças.");
  });
});

describe("buildDayBlock", () => {
  it("puts the text, then what was done", () => {
    expect(
      buildDayBlock({
        body: "Dia bom.",
        tasks: ["Ler artigo"],
        habits: ["Água"],
        focusMinutes: 95,
      }),
    ).toBe(
      [
        "Dia bom.",
        "",
        "### Feito no dia",
        "- [x] Ler artigo",
        "- [x] Hábito: Água",
        "- Foco: 1 h 35",
      ].join("\n"),
    );
  });

  it("is empty when there is nothing", () => {
    expect(buildDayBlock({ body: " ", tasks: [], habits: [], focusMinutes: 0 })).toBe("");
  });

  it("writes minutes and whole hours", () => {
    expect(buildDayBlock({ body: "", tasks: [], habits: [], focusMinutes: 25 })).toBe(
      "### Feito no dia\n- Foco: 25 min",
    );
    expect(buildDayBlock({ body: "", tasks: [], habits: [], focusMinutes: 120 })).toContain("2 h");
  });
});

describe("replaceFocoBlock", () => {
  it("changes only what is between the markers", () => {
    const file = `antes\n${FOCO_BLOCK_START}\nvelho\n${FOCO_BLOCK_END}\ndepois\n`;
    expect(replaceFocoBlock(file, "novo")).toBe(
      `antes\n${FOCO_BLOCK_START}\nnovo\n${FOCO_BLOCK_END}\ndepois\n`,
    );
  });

  it("adds the section at the end when there are no markers", () => {
    expect(replaceFocoBlock("# 2026-12-19\n\nlog\n\n", "novo")).toBe(
      `# 2026-12-19\n\nlog\n\n## Do foco\n\n${FOCO_BLOCK_START}\nnovo\n${FOCO_BLOCK_END}\n`,
    );
  });

  it("keeps an empty block", () => {
    expect(replaceFocoBlock(`${FOCO_BLOCK_START}\nx\n${FOCO_BLOCK_END}`, "")).toBe(
      `${FOCO_BLOCK_START}\n${FOCO_BLOCK_END}`,
    );
  });
});

describe("buildJournalFile", () => {
  it("follows the vault's daily schema", () => {
    const file = buildJournalFile("2026-12-19", "texto", CREATED);
    expect(file.startsWith('---\nid: 202612191432\ntitle: "2026-12-19"\ntype: daily\n')).toBe(true);
    expect(file).toContain("date: 2026-12-19\ntags:\n  - type/daily\n---\n\n# 2026-12-19\n");
    expect(file).toContain("## 1. Foco do Dia (máx. 3)");
    expect(file).toContain("## 2. Log Rápido");
    expect(file).toContain("## 3. Candidatos a Promover (`#promote`)");
    expect(file.endsWith(`## Do foco\n\n${FOCO_BLOCK_START}\ntexto\n${FOCO_BLOCK_END}\n`)).toBe(
      true,
    );
  });
});

describe("commitMessage", () => {
  it("names the note", () => {
    expect(commitMessage("note", "Ideias")).toBe("foco: Ideias");
    expect(commitMessage("update", "Ideias")).toBe("foco: atualização de Ideias");
    expect(commitMessage("day", "2026-12-19")).toBe("foco: nota do dia 2026-12-19");
  });
});

const LINKED = "2026-12-19T12:00:00.000Z";

function note(fields: Partial<VaultNoteInfo> = {}): VaultNoteInfo {
  return {
    id: "n1",
    updatedAt: "2026-12-19T13:00:00.000Z",
    hasText: true,
    private: false,
    ...fields,
  };
}

function link(fields: Partial<VaultLinkInfo> = {}): VaultLinkInfo {
  return {
    state: "synced",
    noteUpdatedAt: "2026-12-19T13:00:00.000Z",
    sentAt: "2026-12-19T13:00:05.000Z",
    ...fields,
  };
}

describe("needsAutoSend", () => {
  it("sends a note edited after linking", () => {
    expect(needsAutoSend(note(), undefined, LINKED)).toBe(true);
  });

  it("skips old, empty, private and trashed notes", () => {
    expect(needsAutoSend(note({ updatedAt: "2026-12-18T10:00:00.000Z" }), undefined, LINKED)).toBe(
      false,
    );
    expect(needsAutoSend(note({ hasText: false }), undefined, LINKED)).toBe(false);
    expect(needsAutoSend(note({ private: true }), undefined, LINKED)).toBe(false);
    expect(needsAutoSend(note({ deletedAt: LINKED }), undefined, LINKED)).toBe(false);
  });

  it("resends only edits after the last send, while the file is the foco's", () => {
    expect(needsAutoSend(note(), link(), LINKED)).toBe(false);
    const edited = note({ updatedAt: "2026-12-19T14:00:00.000Z" });
    expect(needsAutoSend(edited, link(), LINKED)).toBe(true);
    expect(needsAutoSend(edited, link({ state: "detached" }), LINKED)).toBe(false);
  });
});

describe("vaultNoteStatus", () => {
  it("shows nothing while the link is off or for old notes", () => {
    expect(vaultNoteStatus(note(), undefined, undefined)).toBeUndefined();
    expect(
      vaultNoteStatus(note({ updatedAt: "2026-12-18T10:00:00.000Z" }), undefined, LINKED),
    ).toBeUndefined();
  });

  it("follows a note from waiting to sent", () => {
    expect(vaultNoteStatus(note(), undefined, LINKED)).toEqual({ kind: "waiting" });
    expect(vaultNoteStatus(note(), link(), LINKED)).toEqual({
      kind: "sent",
      sentAt: "2026-12-19T13:00:05.000Z",
    });
    expect(vaultNoteStatus(note({ private: true }), undefined, LINKED)).toEqual({
      kind: "private",
    });
  });

  it("offers an update once a curated note changes", () => {
    const detached = link({ state: "detached" });
    expect(vaultNoteStatus(note(), detached, LINKED)).toEqual({
      kind: "curated",
      canSendUpdate: false,
    });
    const edited = note({ updatedAt: "2026-12-19T15:00:00.000Z" });
    expect(vaultNoteStatus(edited, detached, LINKED)).toEqual({
      kind: "curated",
      canSendUpdate: true,
    });
    const pending = link({
      state: "detached",
      noteUpdatedAt: "2026-12-19T14:00:00.000Z",
      update: { sentAt: "2026-12-19T14:00:05.000Z" },
    });
    expect(vaultNoteStatus(edited, pending, LINKED)).toEqual({
      kind: "update-in-inbox",
      canSendUpdate: true,
    });
    expect(
      vaultNoteStatus(note({ updatedAt: "2026-12-19T13:30:00.000Z" }), pending, LINKED),
    ).toEqual({ kind: "update-in-inbox", canSendUpdate: false });
  });
});
