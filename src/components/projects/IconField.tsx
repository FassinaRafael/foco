import { PROJECT_ICONS, type ProjectIcon } from "../../domain/projectIcons";
import { PROJECT_ICON_GLYPHS } from "./projectIconGlyphs";

export interface IconFieldProps {
  /** Absent: no icon chosen. */
  value?: ProjectIcon;
  onChange: (value: ProjectIcon | undefined) => void;
}

/** Grid of project icons; tapping the chosen one again clears it. */
export function IconField({ value, onChange }: IconFieldProps) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="text-label text-secondary mb-1.5">Ícone (opcional)</legend>
      <div className="grid grid-cols-6 gap-2">
        {PROJECT_ICONS.map((icon) => {
          const { icon: Icon, label } = PROJECT_ICON_GLYPHS[icon];
          const selected = value === icon;
          return (
            <button
              key={icon}
              type="button"
              aria-pressed={selected}
              aria-label={label}
              onClick={() => onChange(selected ? undefined : icon)}
              className={[
                "min-h-touch aspect-square rounded-button inline-flex items-center justify-center transition-colors cursor-pointer",
                "focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2",
                selected
                  ? "bg-accent-tint text-accent-text ring-[1.5px] ring-accent"
                  : "bg-surface shadow-hairline text-secondary hover:bg-surface-dim",
              ].join(" ")}
            >
              <Icon size={20} strokeWidth={1.75} />
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
