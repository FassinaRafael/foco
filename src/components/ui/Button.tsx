import type { LucideIcon } from "lucide-react";
import type { ReactNode, Ref } from "react";

export type ButtonVariant = "primary" | "secondary" | "text" | "danger" | "danger-text";

export interface ButtonProps {
  variant?: ButtonVariant;
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  icon?: LucideIcon;
  fullWidth?: boolean;
  className?: string;
  ariaPressed?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "h-button px-5 rounded-button bg-accent text-white text-body-strong hover:bg-accent-pressed active:bg-accent-pressed disabled:opacity-50",
  secondary:
    "h-button px-5 rounded-button bg-surface border border-border-subtle text-primary text-body-strong hover:bg-surface-tint disabled:opacity-50",
  text: "min-h-touch px-3 rounded-button text-accent-text text-body-strong hover:bg-accent-tint disabled:opacity-50",
  /** Confirms an action that destroys data. */
  danger:
    "h-button px-5 rounded-button bg-danger-fill text-white text-body-strong hover:bg-danger-fill-pressed active:bg-danger-fill-pressed disabled:opacity-50",
  /** Starts an action that destroys data (delete, erase). */
  "danger-text":
    "min-h-touch px-3 rounded-button text-danger text-body-strong hover:bg-danger-tint disabled:opacity-50",
};

export function Button({
  variant = "primary",
  children,
  onClick,
  type = "button",
  disabled = false,
  icon: Icon,
  fullWidth = false,
  className,
  ariaPressed,
  ref,
}: ButtonProps) {
  return (
    <button
      ref={ref}
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-pressed={ariaPressed}
      className={[
        "inline-flex items-center justify-center gap-2 transition-[transform,background-color,border-color] active:scale-[0.98] disabled:active:scale-100 cursor-pointer disabled:cursor-not-allowed",
        VARIANT_CLASSES[variant],
        fullWidth ? "w-full" : "",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {Icon && <Icon size={18} strokeWidth={1.75} aria-hidden="true" />}
      <span>{children}</span>
    </button>
  );
}
