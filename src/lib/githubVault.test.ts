import { describe, expect, it, vi } from "vitest";
import {
  VaultError,
  checkRepo,
  decodeBase64,
  encodeBase64,
  getFile,
  isRetryable,
  parseRepo,
  putFile,
} from "./githubVault";

const VAULT = { repo: "rafa/vault", token: "tok" };

function reply(status: number, body: unknown = {}, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), { status, headers });
}

describe("parseRepo", () => {
  it("takes owner/name or a GitHub address", () => {
    expect(parseRepo(" FassinaRafael/vaultBiblioteca ")).toBe("FassinaRafael/vaultBiblioteca");
    expect(parseRepo("https://github.com/rafa/vault.git")).toBe("rafa/vault");
    expect(parseRepo("vault")).toBeUndefined();
    expect(parseRepo("a/b/c")).toBeUndefined();
  });
});

describe("base64", () => {
  it("keeps accents and emoji", () => {
    const text = "Atualização ✓ 🎯\nlinha";
    expect(decodeBase64(encodeBase64(text))).toBe(text);
  });
});

describe("getFile", () => {
  it("reads a file with the token and the encoded path", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () =>
      reply(200, { type: "file", sha: "s1", content: encodeBase64("olá") }),
    );
    expect(await getFile(VAULT, "01_Inbox/Ideia #1.md", fetchImpl)).toEqual({
      path: "01_Inbox/Ideia #1.md",
      sha: "s1",
      content: "olá",
    });
    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe("https://api.github.com/repos/rafa/vault/contents/01_Inbox/Ideia%20%231.md");
    expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer tok");
    expect(init?.cache).toBe("no-store");
  });

  it("returns nothing for a missing file", async () => {
    expect(await getFile(VAULT, "x.md", async () => reply(404))).toBeUndefined();
  });
});

describe("putFile", () => {
  it("sends the content in base64 with the sha and returns the new sha", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => reply(200, { content: { sha: "s2" } }));
    expect(await putFile(VAULT, "a.md", "texto", "foco: a", "s1", fetchImpl)).toBe("s2");
    const init = fetchImpl.mock.calls[0]![1]!;
    expect(init.method).toBe("PUT");
    expect(JSON.parse(init.body as string)).toEqual({
      message: "foco: a",
      content: encodeBase64("texto"),
      sha: "s1",
    });
  });

  it("leaves out the sha for a new file", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => reply(201, { content: { sha: "s1" } }));
    await putFile(VAULT, "a.md", "texto", "foco: a", undefined, fetchImpl);
    expect(JSON.parse(fetchImpl.mock.calls[0]![1]!.body as string)).not.toHaveProperty("sha");
  });
});

describe("errors", () => {
  async function kindOf(response: () => Response | Promise<Response>) {
    try {
      await getFile(VAULT, "a.md", async () => response());
    } catch (error) {
      return (error as VaultError).kind;
    }
    return "none";
  }

  it("tells apart the cases the sync acts on", async () => {
    expect(await kindOf(() => reply(401))).toBe("auth");
    expect(await kindOf(() => reply(403))).toBe("auth");
    expect(await kindOf(() => reply(403, {}, { "x-ratelimit-remaining": "0" }))).toBe("rateLimit");
    expect(await kindOf(() => reply(409))).toBe("conflict");
    expect(await kindOf(() => reply(422))).toBe("conflict");
    expect(await kindOf(() => reply(502))).toBe("network");
    expect(
      await kindOf(() => {
        throw new TypeError("Failed to fetch");
      }),
    ).toBe("network");
  });

  it("retries only network and rate limits", () => {
    expect(isRetryable(new VaultError("network", ""))).toBe(true);
    expect(isRetryable(new VaultError("rateLimit", ""))).toBe(true);
    expect(isRetryable(new VaultError("auth", ""))).toBe(false);
    expect(isRetryable(new Error("x"))).toBe(false);
  });

  it("reports a repository the key cannot see as a key problem", async () => {
    await expect(checkRepo(VAULT, async () => reply(404))).rejects.toMatchObject({ kind: "auth" });
    await expect(checkRepo(VAULT, async () => reply(200, {}))).resolves.toBeUndefined();
  });
});
