import { Library } from "lucide-react";
import { useState } from "react";
import { useToast } from "../../app/toastContext";
import { Button } from "../../components/ui/Button";
import { Tag } from "../../components/ui/Tag";
import { useNote } from "../../data/hooks/useEntity";
import { requestVaultUpdate, useNoteVaultStatus } from "../../data/hooks/useVaultSync";
import type { ID } from "../../data/types";
import type { VaultNoteStatus } from "../../domain/vaultExport";

function label(status: VaultNoteStatus, online: boolean): string | undefined {
  switch (status.kind) {
    case "waiting":
      return online ? "Enviando para o Obsidian" : "Esperando internet";
    case "sent":
      return "No Obsidian";
    case "curated":
      return "No Obsidian, curada";
    case "update-in-inbox":
      return "Atualização na Inbox";
    default:
      return undefined;
  }
}

/**
 * Where the note stands in the Obsidian vault, above its title. A note already curated there gets
 * "Enviar atualização", which sends the changes to the Inbox instead of touching the curated file.
 */
export function NoteVaultStatus({ noteId }: { noteId: ID }) {
  const note = useNote(noteId);
  const status = useNoteVaultStatus(note ?? undefined);
  const showToast = useToast();
  const [sending, setSending] = useState(false);
  if (!status) return null;
  const text = label(status, typeof navigator === "undefined" || navigator.onLine);
  if (!text) return null;
  const canSendUpdate =
    (status.kind === "curated" || status.kind === "update-in-inbox") && status.canSendUpdate;

  const sendUpdate = async () => {
    setSending(true);
    try {
      await requestVaultUpdate(noteId);
      showToast({ message: "Atualização enviada para a Inbox do Obsidian." });
    } catch {
      showToast({ message: "Não consegui enviar a atualização. Tente de novo com internet." });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-1 self-start">
      <Tag icon={Library}>{text}</Tag>
      {canSendUpdate && (
        <Button variant="text" onClick={() => void sendUpdate()} disabled={sending}>
          {sending ? "Enviando..." : "Enviar atualização"}
        </Button>
      )}
    </div>
  );
}
