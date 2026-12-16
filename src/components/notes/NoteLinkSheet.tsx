import { useState } from "react";
import { normalizeLinkUrl } from "../../lib/noteText";
import { BottomSheet } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";

export interface NoteLinkSheetProps {
  open: boolean;
  /** Address of the link under the cursor, when editing one. */
  currentHref?: string;
  onSave: (href: string) => void;
  onRemove: () => void;
  onClose: () => void;
}

/** Adds, edits or removes a link in a note. */
export function NoteLinkSheet({
  open,
  currentHref,
  onSave,
  onRemove,
  onClose,
}: NoteLinkSheetProps) {
  return (
    <BottomSheet open={open} onClose={onClose} title="Link">
      {open && (
        <LinkForm currentHref={currentHref} onSave={onSave} onRemove={onRemove} onClose={onClose} />
      )}
    </BottomSheet>
  );
}

function LinkForm({ currentHref, onSave, onRemove, onClose }: Omit<NoteLinkSheetProps, "open">) {
  const [value, setValue] = useState(currentHref ?? "");
  const [error, setError] = useState(false);

  return (
    <form
      // The address is checked by normalizeLinkUrl: the browser would refuse "exemplo.com".
      noValidate
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        const href = normalizeLinkUrl(value);
        if (!href) {
          setError(true);
          return;
        }
        onSave(href);
      }}
    >
      <h2 className="text-heading text-primary">
        {currentHref ? "Editar link" : "Adicionar link"}
      </h2>
      <Input
        type="url"
        label="Endereço"
        placeholder="exemplo.com"
        value={value}
        onChange={(next) => {
          setValue(next);
          setError(false);
        }}
      />
      {error && (
        <p role="alert" className="text-label text-danger">
          Endereço inválido.
        </p>
      )}
      <Button type="submit" fullWidth>
        Salvar
      </Button>
      {currentHref ? (
        <Button variant="secondary" fullWidth onClick={onRemove}>
          Remover link
        </Button>
      ) : (
        <Button variant="secondary" fullWidth onClick={onClose}>
          Cancelar
        </Button>
      )}
    </form>
  );
}
