import { useId } from "react";
import type { LucideIcon } from "lucide-react";

export interface InputProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  hideLabel?: boolean;
  placeholder?: string;
  type?: "text" | "search" | "date" | "time" | "url" | "password";
  icon?: LucideIcon;
  multiline?: boolean;
  rows?: number;
  id?: string;
  className?: string;
  /** Puts the cursor in the field when it appears. */
  autoFocus?: boolean;
  /** Browser autofill hint ("off" keeps a key out of password managers' suggestions). */
  autoComplete?: string;
}

export function Input({
  value,
  onChange,
  label,
  hideLabel = false,
  placeholder,
  type = "text",
  icon: Icon,
  multiline = false,
  rows = 3,
  id,
  className,
  autoFocus,
  autoComplete,
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  const fieldBase =
    "w-full bg-surface rounded-input border border-border-subtle text-body text-primary placeholder:text-secondary focus:border-[1.5px] focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 transition-colors";

  return (
    <label
      htmlFor={inputId}
      className={["flex flex-col gap-1.5", className ?? ""].filter(Boolean).join(" ")}
    >
      <span className={hideLabel ? "sr-only" : "text-label text-secondary"}>{label}</span>
      {multiline ? (
        <textarea
          id={inputId}
          rows={rows}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className={[fieldBase, "p-3 resize-none"].join(" ")}
        />
      ) : (
        <div className="relative flex items-center">
          {Icon && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-3 flex items-center text-secondary"
            >
              <Icon size={20} strokeWidth={1.75} />
            </span>
          )}
          <input
            id={inputId}
            type={type}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={placeholder}
            autoFocus={autoFocus}
            autoComplete={autoComplete}
            className={[fieldBase, "h-input", Icon ? "pl-10 pr-3" : "px-3"].join(" ")}
          />
        </div>
      )}
    </label>
  );
}
