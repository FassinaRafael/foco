import { afterEach, describe, expect, it } from "vitest";
import {
  VAULT_KEY,
  connectVault,
  disconnectVault,
  getVaultSettings,
  markVaultAuthError,
  markVaultSent,
} from "./vaultStore";

afterEach(() => {
  disconnectVault();
});

describe("vaultStore", () => {
  it("starts off", () => {
    expect(getVaultSettings()).toBeNull();
  });

  it("keeps the link, the last send and a refused key", () => {
    connectVault("rafa/vault", "tok", "2026-12-19T12:00:00.000Z");
    markVaultAuthError("O GitHub recusou a chave.");
    expect(getVaultSettings()).toMatchObject({ repo: "rafa/vault", authError: expect.any(String) });
    markVaultSent("2026-12-19T13:00:00.000Z");
    expect(getVaultSettings()).toEqual({
      repo: "rafa/vault",
      token: "tok",
      connectedAt: "2026-12-19T12:00:00.000Z",
      lastSentAt: "2026-12-19T13:00:00.000Z",
    });
  });

  it("keeps when it was linked when only the key changes", () => {
    connectVault("rafa/vault", "old", "2026-12-19T12:00:00.000Z");
    connectVault("rafa/vault", "new", "2026-12-20T09:00:00.000Z");
    expect(getVaultSettings()).toMatchObject({
      token: "new",
      connectedAt: "2026-12-19T12:00:00.000Z",
    });
    connectVault("rafa/outro", "new", "2026-12-20T09:00:00.000Z");
    expect(getVaultSettings()?.connectedAt).toBe("2026-12-20T09:00:00.000Z");
  });

  it("ignores broken data", () => {
    localStorage.setItem(VAULT_KEY, "{oops");
    expect(getVaultSettings()).toBeNull();
    localStorage.setItem(VAULT_KEY, JSON.stringify({ repo: "a/b" }));
    expect(getVaultSettings()).toBeNull();
  });
});
