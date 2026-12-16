import { afterEach, describe, expect, it, vi } from "vitest";
import { shareText } from "./share";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("shareText", () => {
  it("uses the system share sheet when there is one", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { share });
    expect(await shareText(" Plano ", "linha")).toBe("shared");
    expect(share).toHaveBeenCalledWith({ title: "Plano", text: "linha" });
  });

  it("treats closing the share sheet as cancelled and other errors as failed", async () => {
    vi.stubGlobal("navigator", {
      share: vi.fn().mockRejectedValue(new DOMException("closed", "AbortError")),
    });
    expect(await shareText("Plano", "linha")).toBe("cancelled");

    vi.stubGlobal("navigator", { share: vi.fn().mockRejectedValue(new Error("nope")) });
    expect(await shareText("Plano", "linha")).toBe("failed");
  });

  it("copies the title and text without a share sheet", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    expect(await shareText("Plano", "linha 1\nlinha 2")).toBe("copied");
    expect(writeText).toHaveBeenCalledWith("Plano\n\nlinha 1\nlinha 2");

    vi.stubGlobal("navigator", {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error()) },
    });
    expect(await shareText("", "linha")).toBe("failed");
  });
});
