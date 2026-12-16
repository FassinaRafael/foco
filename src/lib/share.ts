export type ShareResult = "shared" | "copied" | "cancelled" | "failed";

/**
 * Shares a text with the system share sheet (Android: WhatsApp, e-mail...). Without it, copies
 * the title and text to the clipboard. Closing the share sheet is "cancelled", not an error.
 */
export async function shareText(title: string, text: string): Promise<ShareResult> {
  const cleanTitle = title.trim();
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ title: cleanTitle || undefined, text: text || cleanTitle });
      return "shared";
    } catch (error) {
      return error instanceof DOMException && error.name === "AbortError" ? "cancelled" : "failed";
    }
  }
  try {
    await navigator.clipboard.writeText([cleanTitle, text].filter(Boolean).join("\n\n"));
    return "copied";
  } catch {
    return "failed";
  }
}
