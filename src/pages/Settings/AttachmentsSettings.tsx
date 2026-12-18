import { FolderDown, FolderUp } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useToast } from "../../app/toastContext";
import { ProgressBar } from "../../components/ui/ProgressBar";
import { Section } from "../../components/ui/Section";
import { useAttachments } from "../../data/hooks/useAttachments";
import { readAllAttachments, restoreAttachments } from "../../data/repositories/attachmentsRepo";
import { attachmentsSize, formatFileSize, summarizeAttachments } from "../../domain/attachments";
import {
  attachmentsZipFileName,
  buildAttachmentsZip,
  parseAttachmentsZip,
} from "../../lib/attachmentsZip";
import { toDateKey } from "../../lib/dates";
import { storageEstimate } from "../../lib/storage";
import { SettingsRow } from "./SettingsRow";

function downloadBytes(bytes: Uint8Array, fileName: string) {
  const blob = new Blob([bytes.slice().buffer], { type: "application/zip" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function filesWord(count: number): string {
  return count === 1 ? "1 arquivo" : `${count} arquivos`;
}

/** "Anexos" in Ajustes: space used, and the .zip backup of the files. */
export function AttachmentsSettings() {
  const showToast = useToast();
  const attachments = useAttachments();
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [estimate, setEstimate] = useState<{ usage: number; quota: number } | null>(null);
  const total = attachments ? attachmentsSize(attachments) : 0;

  // How much this site uses on the phone; read again when the attachments change.
  useEffect(() => {
    let cancelled = false;
    void storageEstimate().then((value) => {
      if (!cancelled) setEstimate(value);
    });
    return () => {
      cancelled = true;
    };
  }, [total]);

  if (!attachments) return null;

  async function handleExport() {
    setError(null);
    setBusy(true);
    try {
      const items = await readAllAttachments();
      const exportedAt = new Date().toISOString();
      downloadBytes(
        buildAttachmentsZip(items, exportedAt),
        attachmentsZipFileName(toDateKey(new Date(exportedAt))),
      );
      showToast({ message: `Anexos exportados: ${filesWord(items.length)}.` });
    } catch {
      setError("Não foi possível exportar os anexos.");
    } finally {
      setBusy(false);
    }
  }

  async function handleFileChosen(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // choosing the same file again must fire change
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const result = parseAttachmentsZip(new Uint8Array(await file.arrayBuffer()));
      if (!result.ok) {
        setError(result.error);
        return;
      }
      await restoreAttachments(result.items);
      showToast({ message: `Anexos importados: ${filesWord(result.items.length)}.` });
    } catch {
      setError("Não foi possível importar os anexos. Nada foi alterado.");
    } finally {
      setBusy(false);
    }
  }

  const usedPercent = estimate && estimate.quota > 0 ? (estimate.usage / estimate.quota) * 100 : 0;

  return (
    <div className="flex flex-col gap-1.5">
      <Section label="Anexos">
        <div className="bg-surface rounded-card px-row py-2.5 min-h-row-min shadow-hairline flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-body text-primary">Espaço usado</span>
            <span className="text-body-strong text-primary tabular-nums">
              {formatFileSize(total)}
            </span>
          </div>
          {estimate && (
            <ProgressBar value={usedPercent} label="Espaço usado pelo foco neste aparelho" />
          )}
          <span className="text-label text-secondary">
            {summarizeAttachments(attachments)}
            {estimate
              ? `. Ao todo, o foco ocupa ${formatFileSize(estimate.usage)} de ${formatFileSize(estimate.quota)} que o navegador permite.`
              : ""}
          </span>
        </div>
        <SettingsRow
          icon={FolderDown}
          label="Exportar anexos (.zip)"
          onClick={handleExport}
          disabled={busy || attachments.length === 0}
        />
        <SettingsRow
          icon={FolderUp}
          label="Importar anexos"
          onClick={() => fileInput.current?.click()}
          disabled={busy}
        />
      </Section>
      <span className="text-label text-secondary pl-2.5">
        O backup JSON não leva os arquivos. Exporte os anexos à parte para guardar uma cópia.
      </span>
      <input
        ref={fileInput}
        type="file"
        accept="application/zip,.zip"
        aria-label="Arquivo de anexos"
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => void handleFileChosen(event)}
      />
      {error && (
        <p role="alert" className="text-label text-danger pl-2.5">
          {error}
        </p>
      )}
    </div>
  );
}
