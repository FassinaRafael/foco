/** An attachment as the blocks show it (pages map the stored record to this). */
export interface AttachmentView {
  id: string;
  name: string;
  /** Photos show as thumbnails and open full screen; files show as rows. */
  kind: "photo" | "file";
  /** "PDF · 1,4 MB", "Foto · 0,9 MB". */
  detail: string;
  /** Object URL of the bytes; missing while loading (an icon shows instead). */
  url?: string;
}
