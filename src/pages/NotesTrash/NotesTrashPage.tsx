import { Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { useToast } from "../../app/toastContext";
import { TrashConfirmSheet } from "../../components/notes/TrashConfirmSheet";
import { TrashNoteRow } from "../../components/notes/TrashNoteRow";
import { TrashNoteSheet } from "../../components/notes/TrashNoteSheet";
import { BackHeader } from "../../components/ui/BackHeader";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { ScreenTitle } from "../../components/ui/ScreenTitle";
import { useTrashedNotes } from "../../data/hooks/useCollections";
import {
  deleteNote,
  emptyNoteTrash,
  purgeExpiredNotes,
  restoreNoteFromTrash,
} from "../../data/repositories/notesRepo";
import type { ID, Note } from "../../data/types";
import {
  TRASH_DAYS,
  isTrashExpired,
  sortTrashedNotes,
  trashDaysLeft,
  trashDaysLeftLabel,
  trashStatusLabel,
} from "../../domain/noteTrash";
import { noteCardText, notePlainText } from "../../lib/noteText";
import { useToday } from "../../lib/useNow";

type Confirm = { kind: "erase"; id: ID } | { kind: "empty" } | null;

export function NotesTrashPage() {
  const navigate = useNavigate();
  const showToast = useToast();
  const today = useToday();
  const trashed = useTrashedNotes();
  const [openId, setOpenId] = useState<ID | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);

  // Erases what is past its 30 days (also done when the app opens), so the list never shows it.
  useEffect(() => {
    purgeExpiredNotes(today).catch(() => undefined);
  }, [today]);

  if (!trashed) return null;

  const notes = sortTrashedNotes(trashed.filter((note) => !isTrashExpired(note, today)));
  const cardOf = (note: Note) => noteCardText(note.title, notePlainText(note));
  const openNote = notes.find((note) => note.id === openId);

  async function restore(id: ID) {
    setOpenId(null);
    try {
      await restoreNoteFromTrash(id);
      showToast({
        message: "Nota restaurada.",
        actionLabel: "Abrir",
        onAction: () => navigate(`/notas/${id}`),
      });
    } catch {
      showToast({ message: "Não foi possível restaurar." });
    }
  }

  async function confirmErase() {
    const current = confirm;
    setConfirm(null);
    setOpenId(null);
    try {
      if (current?.kind === "erase") {
        await deleteNote(current.id);
        showToast({ message: "Nota apagada de vez." });
      } else if (current?.kind === "empty") {
        const count = await emptyNoteTrash();
        showToast({
          message: count === 1 ? "1 nota apagada de vez." : `${count} notas apagadas de vez.`,
        });
      }
    } catch {
      showToast({ message: "Não foi possível apagar." });
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-section">
      <header className="flex flex-col gap-1">
        <BackHeader backTo="/notas" backLabel="Voltar para Notas" />
        <ScreenTitle>Lixeira</ScreenTitle>
        <p className="text-label text-secondary text-pretty">
          As notas ficam aqui por {TRASH_DAYS} dias e depois são apagadas de vez.
        </p>
      </header>

      {notes.length === 0 ? (
        <EmptyState
          icon={Trash2}
          message="A lixeira está vazia."
          actionLabel="Voltar para Notas"
          onAction={() => navigate("/notas")}
        />
      ) : (
        <>
          <ul aria-label="Notas na lixeira" className="flex flex-col gap-list">
            {notes.map((note) => {
              const card = cardOf(note);
              const left = trashDaysLeft(note.deletedAt ?? "", today);
              return (
                <li key={note.id}>
                  <TrashNoteRow
                    title={card.title}
                    preview={card.preview}
                    daysLeftLabel={trashDaysLeftLabel(left)}
                    lastDay={left <= 1}
                    onOpen={() => setOpenId(note.id)}
                  />
                </li>
              );
            })}
          </ul>
          <Button variant="danger-text" fullWidth onClick={() => setConfirm({ kind: "empty" })}>
            Esvaziar lixeira
          </Button>
        </>
      )}

      {openNote && (
        <TrashNoteSheet
          open
          onClose={() => setOpenId(null)}
          title={cardOf(openNote).title}
          statusLabel={trashStatusLabel(openNote.deletedAt ?? "", today)}
          preview={cardOf(openNote).preview}
          onRestore={() => void restore(openNote.id)}
          onErase={() => {
            // One sheet at a time: the confirmation takes the note sheet's place.
            setOpenId(null);
            setConfirm({ kind: "erase", id: openNote.id });
          }}
        />
      )}

      <TrashConfirmSheet
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm?.kind === "empty" ? "Esvaziar a lixeira?" : "Apagar esta nota de vez?"}
        message={
          confirm?.kind === "empty"
            ? `${notes.length === 1 ? "A nota da lixeira será apagada" : `As ${notes.length} notas da lixeira serão apagadas`} de vez. Isso não pode ser desfeito.`
            : "Ela será apagada de vez. Isso não pode ser desfeito."
        }
        confirmLabel={confirm?.kind === "empty" ? "Esvaziar lixeira" : "Apagar de vez"}
        onConfirm={() => void confirmErase()}
      />
    </div>
  );
}
