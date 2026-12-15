export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}

/** On/off toggle. The visible track is small; the button keeps a 44px touch target. */
export function Switch({ checked, onChange, label, disabled = false }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="min-h-touch min-w-touch -mr-1 flex items-center justify-center rounded-pill cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-accent"
    >
      <span
        aria-hidden="true"
        className={[
          "w-12 h-7 rounded-pill p-1 flex items-center transition-colors",
          checked ? "bg-accent" : "bg-control-off",
        ].join(" ")}
      >
        <span
          className={[
            "size-5 rounded-full bg-surface transition-transform",
            checked ? "translate-x-5" : "translate-x-0",
          ].join(" ")}
        />
      </span>
    </button>
  );
}
