import { FileText, Image as ImageIcon, Paperclip, Trash2 } from "lucide-react";
import { Section } from "../ui/Section";
import type { AttachmentView } from "./types";
import { wasJustRestored } from "../../lib/recentlyRestored";

export interface AttachmentsSectionProps {
  attachments: readonly AttachmentView[];
  onAdd: () => void;
  onOpenPhoto: (id: string) => void;
  onDelete: (id: string) => void;
  /** Files that could not be attached, one line each (red). */
  errors?: readonly string[];
  /** What did get attached alongside an error ("As outras 2 fotos foram anexadas."). */
  notice?: string;
  /** Saving: the add button waits. */
  busy?: boolean;
  /** Files can be opened but not added or deleted (an archived project). */
  readOnly?: boolean;
}

/** The "Anexos" block of a task, a project or a note: photos as thumbnails, files as rows. */
export function AttachmentsSection({
  attachments,
  onAdd,
  onOpenPhoto,
  onDelete,
  errors = [],
  notice,
  busy = false,
  readOnly = false,
}: AttachmentsSectionProps) {
  const photos = attachments.filter((item) => item.kind === "photo");
  const files = attachments.filter((item) => item.kind === "file");

  return (
    <Section label="Anexos" count={attachments.length > 0 ? attachments.length : undefined}>
      {photos.length > 0 && (
        <ul aria-label="Fotos" className="grid grid-cols-3 gap-list">
          {photos.map((photo) => (
            <li key={photo.id} className={wasJustRestored(photo.id) ? "animate-row-in" : undefined}>
              <button
                type="button"
                aria-label={`Abrir ${photo.name}`}
                onClick={() => onOpenPhoto(photo.id)}
                className="block w-full aspect-square overflow-hidden rounded-card bg-surface shadow-hairline active:scale-[0.98] transition-transform cursor-pointer"
              >
                {photo.url ? (
                  <img src={photo.url} alt="" className="size-full object-cover" />
                ) : (
                  <span className="size-full inline-flex items-center justify-center text-secondary">
                    <ImageIcon size={22} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      {files.length > 0 && (
        <ul aria-label="Arquivos" className="flex flex-col gap-list">
          {files.map((file) => (
            <li
              key={file.id}
              className={[
                "bg-surface rounded-card px-row py-1 min-h-row-min shadow-hairline flex items-center gap-3",
                wasJustRestored(file.id) ? "animate-restored" : "",
              ].join(" ")}
            >
              <FileText
                size={20}
                strokeWidth={1.75}
                className="text-secondary shrink-0"
                aria-hidden="true"
              />
              {file.url ? (
                <a
                  href={file.url}
                  download={file.name}
                  className="flex-1 min-w-0 min-h-touch flex flex-col justify-center"
                >
                  <FileLabel name={file.name} detail={file.detail} />
                </a>
              ) : (
                <span className="flex-1 min-w-0 min-h-touch flex flex-col justify-center">
                  <FileLabel name={file.name} detail={file.detail} />
                </span>
              )}
              {!readOnly && (
                <button
                  type="button"
                  aria-label={`Excluir ${file.name}`}
                  onClick={() => onDelete(file.id)}
                  className="size-touch -mr-2 rounded-button text-secondary hover:text-danger hover:bg-danger-tint inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <Trash2 size={18} strokeWidth={1.75} aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {errors.length > 0 && (
        <div role="alert" className="flex flex-col gap-1 px-2.5">
          {errors.map((message, index) => (
            <p key={index} className="text-label text-danger">
              {message}
            </p>
          ))}
          {notice && <p className="text-label text-secondary">{notice}</p>}
        </div>
      )}

      {!readOnly && (
        <button
          type="button"
          onClick={onAdd}
          disabled={busy}
          className="min-h-touch px-2.5 rounded-card text-body-strong text-accent-text hover:bg-accent-tint/60 active:scale-[0.99] disabled:opacity-50 inline-flex items-center justify-start gap-2 transition-[transform,background-color] cursor-pointer disabled:cursor-wait"
        >
          <Paperclip size={16} strokeWidth={2} aria-hidden="true" />
          {busy ? "Anexando…" : "Anexar arquivo"}
        </button>
      )}
    </Section>
  );
}

function FileLabel({ name, detail }: { name: string; detail: string }) {
  return (
    <>
      <span className="text-body text-primary truncate">{name}</span>
      <span className="text-label text-secondary">{detail}</span>
    </>
  );
}
