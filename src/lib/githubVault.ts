/**
 * The few calls to GitHub's Contents API the vault link needs. The browser calls GitHub directly
 * with the user's fine-grained token (only Contents of the vault repository), so nothing passes
 * through the foco's server. Errors come back as `VaultError` with a kind the sync can act on.
 */

const API = "https://api.github.com";

export type VaultErrorKind = "auth" | "notFound" | "conflict" | "rateLimit" | "network" | "other";

export class VaultError extends Error {
  readonly kind: VaultErrorKind;
  readonly status?: number;

  constructor(kind: VaultErrorKind, message: string, status?: number) {
    super(message);
    this.name = "VaultError";
    this.kind = kind;
    this.status = status;
  }
}

/** Whether trying again later may work (no internet, GitHub busy or the hourly limit). */
export function isRetryable(error: unknown): boolean {
  return error instanceof VaultError && (error.kind === "network" || error.kind === "rateLimit");
}

export interface VaultRepo {
  /** "owner/name". */
  repo: string;
  token: string;
}

export interface VaultFile {
  path: string;
  sha: string;
  content: string;
}

type Fetch = typeof fetch;

/** "owner/name" from what the user typed (also takes a github.com address). */
export function parseRepo(input: string): string | undefined {
  const clean = input
    .trim()
    .replace(/^https?:\/\/(www\.)?github\.com\//i, "")
    .replace(/\.git$/i, "")
    .replace(/\/+$/, "");
  return /^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/.test(clean) ? clean : undefined;
}

function encodePath(path: string): string {
  return path.split("/").map(encodeURIComponent).join("/");
}

export function encodeBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

export function decodeBase64(base64: string): string {
  const binary = atob(base64.replace(/\s/g, ""));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

async function call(
  vault: VaultRepo,
  path: string,
  init: RequestInit = {},
  fetchImpl: Fetch = fetch,
): Promise<Response> {
  let response: Response;
  try {
    response = await fetchImpl(`${API}/repos/${vault.repo}${path}`, {
      ...init,
      cache: "no-store",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${vault.token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        ...(init.body ? { "Content-Type": "application/json" } : {}),
      },
    });
  } catch {
    throw new VaultError("network", "Sem conexão com o GitHub.");
  }
  if (response.ok) return response;
  const status = response.status;
  if (status === 401) throw new VaultError("auth", "O GitHub recusou a chave.", status);
  if (status === 403 || status === 429) {
    if (status === 429 || response.headers.get("x-ratelimit-remaining") === "0") {
      throw new VaultError("rateLimit", "O GitHub pediu para esperar um pouco.", status);
    }
    throw new VaultError("auth", "A chave não tem permissão neste repositório.", status);
  }
  if (status === 404) throw new VaultError("notFound", "Não encontrado.", status);
  if (status === 409 || status === 422) {
    throw new VaultError("conflict", "O arquivo mudou no GitHub.", status);
  }
  if (status >= 500) throw new VaultError("network", "O GitHub não respondeu.", status);
  throw new VaultError("other", `O GitHub respondeu ${status}.`, status);
}

/**
 * Checks the repository and the token. Reading works with any valid key; writing can only be
 * checked by writing, so a key without write access shows up on the first send.
 */
export async function checkRepo(vault: VaultRepo, fetchImpl: Fetch = fetch): Promise<void> {
  try {
    await call(vault, "", {}, fetchImpl);
  } catch (error) {
    if (error instanceof VaultError && error.kind === "notFound") {
      throw new VaultError("auth", "A chave não enxerga esse repositório.", error.status);
    }
    throw error;
  }
}

/** The file at `path`, or undefined when there is none. */
export async function getFile(
  vault: VaultRepo,
  path: string,
  fetchImpl: Fetch = fetch,
): Promise<VaultFile | undefined> {
  try {
    const response = await call(vault, `/contents/${encodePath(path)}`, {}, fetchImpl);
    const data = (await response.json()) as { sha?: string; content?: string; type?: string };
    if (data.type !== "file" || !data.sha) return undefined;
    return { path, sha: data.sha, content: decodeBase64(data.content ?? "") };
  } catch (error) {
    if (error instanceof VaultError && error.kind === "notFound") return undefined;
    throw error;
  }
}

/**
 * Writes `content` at `path`: creates the file without `sha`, replaces it with the `sha` it had.
 * Returns the new sha. A `sha` that no longer matches throws a "conflict".
 */
export async function putFile(
  vault: VaultRepo,
  path: string,
  content: string,
  message: string,
  sha?: string,
  fetchImpl: Fetch = fetch,
): Promise<string> {
  const response = await call(
    vault,
    `/contents/${encodePath(path)}`,
    {
      method: "PUT",
      body: JSON.stringify({ message, content: encodeBase64(content), ...(sha ? { sha } : {}) }),
    },
    fetchImpl,
  );
  const data = (await response.json()) as { content?: { sha?: string } };
  const newSha = data.content?.sha;
  if (!newSha) throw new VaultError("other", "O GitHub não devolveu a versão do arquivo.");
  return newSha;
}
