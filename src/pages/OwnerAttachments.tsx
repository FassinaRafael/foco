import { useState } from "react";
import { AttachSheet } from "../components/attachments/AttachSheet";
import { AttachmentViewer } from "../components/attachments/AttachmentViewer";
import { AttachmentsSection } from "../components/attachments/AttachmentsSection";
import type { AttachmentView } from "../components/attachments/types";
import { useToast } from "../app/toastContext";
import { useAttachmentUrls, useOwnerAttachments } from "../data/hooks/useAttachments";
import {
  addAttachment,
  deleteAttachment,
  getAttachmentData,
  restoreAttachments,
} from "../data/repositories/attachmentsRepo";
import type { Attachment, AttachmentOwner, ID } from "../data/types";
import {
  MAX_ATTACHMENT_BYTES,
  formatFileKind,
  formatFileSize,
  isImageType,
  isTooBig,
  tooBigMessage,
} from "../domain/attachments";
import { prepareFile } from "../lib/photoShrink";
import { requestPersistentStorage } from "../lib/storage";

const NO_SPACE =
  "Não deu para salvar: o navegador está sem espaço. Libere espaço no celular ou exclua anexos antigos.";

function toView(attachment: Attachment, url: string | undefined): AttachmentView {
  return {
    id: attachment.id,
    name: attachment.name,
    kind: isImageType(attachment.type) ? "photo" : "file",
    detail: `${formatFileKind(attachment.name, attachment.type)} · ${formatFileSize(attachment.size)}`,
    url,
  };
}

function attachedNotice(count: number): string | undefined {
  if (count === 0) return undefined;
  return count === 1
    ? "O outro arquivo foi anexado."
    : `Os outros ${count} arquivos foram anexados.`;
}

export interface OwnerAttachmentsProps {
  /** The task (or subtask), project or note the files belong to. */
  owner: AttachmentOwner;
  /** Files can be opened, not added or deleted (an archived project). */
  readOnly?: boolean;
  /** No "Anexos" block while there is nothing in it (project page, note): the sheet still opens. */
  hideWhenEmpty?: boolean;
  /** The attach sheet, when the page opens it from elsewhere (a footer link, the options sheet). */
  sheetOpen?: boolean;
  onSheetOpenChange?: (open: boolean) => void;
}

/** The "Anexos" block of a task, a project or a note, with its sheet and photo viewer. */
export function OwnerAttachments({
  owner,
  readOnly = false,
  hideWhenEmpty = false,
  sheetOpen: sheetOpenProp,
  onSheetOpenChange,
}: OwnerAttachmentsProps) {
  const showToast = useToast();
  const attachments = useOwnerAttachments(owner);
  const urls = useAttachmentUrls(attachments ?? []);
  const [sheetOpenState, setSheetOpenState] = useState(false);
  const sheetOpen = sheetOpenProp ?? sheetOpenState;
  function setSheetOpen(open: boolean) {
    setSheetOpenState(open);
    onSheetOpenChange?.(open);
  }
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | undefined>();
  const [openPhotoId, setOpenPhotoId] = useState<ID | null>(null);

  if (!attachments) return null;

  const views = attachments.map((item) => toView(item, urls.get(item.id)));
  const photos = views.filter((item) => item.kind === "photo");
  const openIndex = photos.findIndex((item) => item.id === openPhotoId);
  const openPhoto = openIndex >= 0 ? (photos[openIndex] ?? null) : null;

  async function handleFiles(files: File[]) {
    setBusy(true);
    setErrors([]);
    setNotice(undefined);
    const failed: string[] = [];
    let saved = 0;
    for (const file of files) {
      const prepared = await prepareFile(file);
      const size = prepared.data.byteLength;
      if (isTooBig(size)) {
        failed.push(tooBigMessage(file.name, size));
        continue;
      }
      const result = await addAttachment(owner, prepared);
      if (result.ok) {
        saved += 1;
      } else if (result.reason === "no-space") {
        failed.push(NO_SPACE);
        break;
      } else {
        failed.push(`Não foi possível anexar ${file.name}.`);
      }
    }
    setBusy(false);
    setErrors(failed);
    setNotice(failed.length > 0 ? attachedNotice(saved) : undefined);
    // Files are heavier than text: ask the browser not to clear this site's data.
    if (saved > 0) void requestPersistentStorage();
  }

  async function handleDelete(id: ID) {
    setOpenPhotoId(null);
    const snapshot = await deleteAttachment(id);
    if (snapshot.length === 0) return;
    showToast({
      message: "Anexo excluído.",
      actionLabel: "Desfazer",
      undoneMessage: "Anexo de volta",
      onAction: async () => {
        try {
          await restoreAttachments(snapshot);
        } catch {
          showToast({ message: "Não foi possível desfazer." });
        }
      },
    });
  }

  const canShareFiles =
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function";

  async function handleShare(id: ID) {
    const attachment = attachments?.find((item) => item.id === id);
    const data = attachment ? await getAttachmentData(id) : undefined;
    if (!attachment || !data) return;
    const file = new File([data], attachment.name, { type: attachment.type });
    if (!navigator.canShare({ files: [file] })) {
      showToast({ message: "Este aparelho não compartilha este arquivo." });
      return;
    }
    try {
      await navigator.share({ files: [file], title: attachment.name });
    } catch {
      // Closing the share sheet is not an error.
    }
  }

  const hidden = hideWhenEmpty && views.length === 0 && errors.length === 0 && !busy;
  if (readOnly && views.length === 0) return null;

  return (
    <>
      {!hidden && (
        <AttachmentsSection
          attachments={views}
          onAdd={() => setSheetOpen(true)}
          onOpenPhoto={setOpenPhotoId}
          onDelete={(id) => void handleDelete(id)}
          errors={errors}
          notice={notice}
          busy={busy}
          readOnly={readOnly}
        />
      )}
      {!readOnly && (
        <AttachSheet
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          onFiles={(files) => void handleFiles(files)}
          limitLabel={formatFileSize(MAX_ATTACHMENT_BYTES)}
        />
      )}
      <AttachmentViewer
        photo={openPhoto}
        position={photos.length > 1 ? `${openIndex + 1} de ${photos.length}` : undefined}
        onClose={() => setOpenPhotoId(null)}
        onDelete={readOnly ? undefined : (id) => void handleDelete(id)}
        onShare={canShareFiles ? (id) => void handleShare(id) : undefined}
      />
    </>
  );
}
