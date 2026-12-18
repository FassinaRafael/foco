import { Camera, FileUp, Images, type LucideIcon } from "lucide-react";
import { useRef, type ChangeEvent, type RefObject } from "react";
import { BottomSheet } from "../ui/BottomSheet";

export interface AttachSheetProps {
  open: boolean;
  onClose: () => void;
  /** The files chosen (one from the camera, one or more from the gallery or files). */
  onFiles: (files: File[]) => void;
  /** "10 MB", shown in the caption. */
  limitLabel: string;
}

/** "Anexar": take a photo, pick from the gallery, or pick any file. */
export function AttachSheet({ open, onClose, onFiles, limitLabel }: AttachSheetProps) {
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const anyFile = useRef<HTMLInputElement>(null);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = ""; // choosing the same file again must fire change
    if (files.length === 0) return;
    onClose();
    onFiles(files);
  }

  return (
    <BottomSheet open={open} onClose={onClose} title="Anexar">
      <h2 className="text-heading text-primary">Anexar</h2>
      <div className="flex flex-col gap-list">
        <SheetOption icon={Camera} label="Tirar foto" input={camera} />
        <SheetOption icon={Images} label="Escolher da galeria" input={gallery} />
        <SheetOption icon={FileUp} label="Escolher arquivo" input={anyFile} />
      </div>
      <p className="text-label text-secondary">
        Até {limitLabel} por arquivo. As fotos ficam menores ao salvar, e tudo fica só neste
        aparelho.
      </p>
      <input
        ref={camera}
        type="file"
        accept="image/*"
        capture="environment"
        aria-label="Foto da câmera"
        className="sr-only"
        tabIndex={-1}
        onChange={handleChange}
      />
      <input
        ref={gallery}
        type="file"
        accept="image/*"
        multiple
        aria-label="Fotos da galeria"
        className="sr-only"
        tabIndex={-1}
        onChange={handleChange}
      />
      <input
        ref={anyFile}
        type="file"
        multiple
        aria-label="Arquivos"
        className="sr-only"
        tabIndex={-1}
        onChange={handleChange}
      />
    </BottomSheet>
  );
}

function SheetOption({
  icon: Icon,
  label,
  input,
}: {
  icon: LucideIcon;
  label: string;
  input: RefObject<HTMLInputElement | null>;
}) {
  return (
    <button
      type="button"
      onClick={() => input.current?.click()}
      className="bg-surface-tint rounded-card px-row py-2.5 min-h-row-min w-full flex items-center gap-3 text-left hover:bg-surface-tint/70 active:scale-[0.99] transition-[transform,background-color] cursor-pointer"
    >
      <Icon size={20} strokeWidth={1.75} className="text-secondary shrink-0" aria-hidden="true" />
      <span className="text-body text-primary">{label}</span>
    </button>
  );
}
