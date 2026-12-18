import { Copy, Paperclip, Share2, Trash2, type LucideIcon } from "lucide-react";
import { BottomSheet } from "../ui/BottomSheet";

export interface NoteOptionsSheetProps {
  open: boolean;
  onClose: () => void;
  /** Opens the attach sheet (photo, gallery or file). */
  onAttach?: () => void;
  /** Shares the text only, not the files. */
  onShare: () => void;
  onDuplicate: () => void;
  /** Moves the note to the trash (it can be restored there for 30 days). */
  onTrash: () => void;
}

/** Actions on a saved note: attach a file, share its text, duplicate it or move it to the trash. */
export function NoteOptionsSheet({
  open,
  onClose,
  onAttach,
  onShare,
  onDuplicate,
  onTrash,
}: NoteOptionsSheetProps) {
  return (
    <BottomSheet open={open} onClose={onClose} title="Opções da nota">
      <h2 className="text-heading text-primary">Opções da nota</h2>
      <div className="flex flex-col gap-list">
        {onAttach && <OptionRow icon={Paperclip} label="Anexar arquivo" onClick={onAttach} />}
        <OptionRow icon={Share2} label="Compartilhar" onClick={onShare} />
        <OptionRow icon={Copy} label="Duplicar" onClick={onDuplicate} />
        <OptionRow icon={Trash2} label="Mover para a lixeira" onClick={onTrash} />
      </div>
    </BottomSheet>
  );
}

interface OptionRowProps {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
}

function OptionRow({ icon: Icon, label, onClick }: OptionRowProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full min-h-row-min px-row rounded-card flex items-center gap-3 text-left text-body text-primary bg-surface-tint hover:bg-surface-dim transition-[transform,background-color] active:scale-[0.99] cursor-pointer"
    >
      <Icon size={18} strokeWidth={1.75} className="shrink-0 text-secondary" aria-hidden="true" />
      {label}
    </button>
  );
}
