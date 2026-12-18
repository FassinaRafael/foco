import { Share2, Trash2, X } from "lucide-react";
import { useRef } from "react";
import { useModalFocusTrap } from "../ui/useModalFocusTrap";
import type { AttachmentView } from "./types";

export interface AttachmentViewerProps {
  /** The photo shown; null closes the viewer. */
  photo: AttachmentView | null;
  /** "1 de 2". */
  position?: string;
  onClose: () => void;
  /** Left out when the files are read-only (an archived project): no Excluir. */
  onDelete?: (id: string) => void;
  /** Missing where the phone cannot share files. */
  onShare?: (id: string) => void;
}

const ICON_BUTTON =
  "size-touch rounded-button text-white hover:bg-white/15 active:scale-95 inline-flex items-center justify-center shrink-0 transition-[transform,background-color] cursor-pointer";

/** A photo full screen, with Compartilhar and Excluir. */
export function AttachmentViewer({
  photo,
  position,
  onClose,
  onDelete,
  onShare,
}: AttachmentViewerProps) {
  const ref = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useModalFocusTrap({
    open: photo !== null,
    onClose,
    containerRef: ref,
    initialFocusRef: closeRef,
  });

  if (!photo) return null;

  return (
    <section
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={photo.name}
      className="fixed inset-0 z-50 bg-viewer animate-scrim-in flex flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
    >
      <header className="flex items-center gap-2 px-2 py-1">
        <button
          ref={closeRef}
          type="button"
          aria-label="Fechar"
          onClick={onClose}
          className={ICON_BUTTON}
        >
          <X size={22} strokeWidth={1.75} aria-hidden="true" />
        </button>
        <div className="flex-1 min-w-0 flex flex-col">
          <span className="text-body-strong text-white truncate">{photo.name}</span>
          <span className="text-label text-white/70">
            {position ? `${position} · ${photo.detail}` : photo.detail}
          </span>
        </div>
      </header>
      <div className="flex-1 min-h-0 flex items-center justify-center p-2">
        {photo.url && (
          <img src={photo.url} alt={photo.name} className="max-w-full max-h-full object-contain" />
        )}
      </div>
      <footer className="flex items-center justify-around px-gutter py-2">
        {onShare && (
          <button
            type="button"
            onClick={() => onShare(photo.id)}
            className="min-h-touch px-4 rounded-button text-white text-body-strong hover:bg-white/15 inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Share2 size={18} strokeWidth={1.75} aria-hidden="true" />
            Compartilhar
          </button>
        )}
        {onDelete && (
          <button
            type="button"
            onClick={() => onDelete(photo.id)}
            className="min-h-touch px-4 rounded-button text-white text-body-strong hover:bg-white/15 inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Trash2 size={18} strokeWidth={1.75} aria-hidden="true" />
            Excluir
          </button>
        )}
      </footer>
    </section>
  );
}
