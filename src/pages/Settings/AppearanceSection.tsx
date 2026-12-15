import { Check, ChevronRight, Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { BottomSheet } from "../../components/ui/BottomSheet";
import { Section } from "../../components/ui/Section";
import { useTheme, type ThemePreference } from "../../lib/theme";

const THEME_OPTIONS: ReadonlyArray<{
  value: ThemePreference;
  label: string;
  description: string;
  icon: LucideIcon;
}> = [
  {
    value: "system",
    label: "Sistema",
    description: "Segue a aparência do aparelho",
    icon: Monitor,
  },
  {
    value: "light",
    label: "Claro",
    description: "Fundo claro com destaque índigo",
    icon: Sun,
  },
  {
    value: "dark",
    label: "Escuro",
    description: "Fundo escuro confortável à noite",
    icon: Moon,
  },
];

export function AppearanceSection() {
  const { preference, setPreference } = useTheme();
  const [sheetOpen, setSheetOpen] = useState(false);

  const current = THEME_OPTIONS.find((item) => item.value === preference) ?? THEME_OPTIONS[0]!;
  const CurrentIcon = current.icon;

  return (
    <>
      <Section label="Aparência">
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="bg-surface rounded-card px-row py-2.5 min-h-row-min w-full flex items-center justify-between gap-3 text-left hover:bg-surface/80 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <CurrentIcon
              size={20}
              strokeWidth={1.75}
              className="text-secondary shrink-0"
              aria-hidden="true"
            />
            <span className="text-body text-primary">Tema</span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <span className="text-body text-secondary">{current.label}</span>
            <ChevronRight
              size={16}
              strokeWidth={1.75}
              className="text-secondary shrink-0"
              aria-hidden="true"
            />
          </div>
        </button>
      </Section>

      <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Tema">
        <h2 className="text-heading text-primary">Tema</h2>
        <div role="radiogroup" aria-label="Escolher tema" className="flex flex-col gap-list">
          {THEME_OPTIONS.map((option) => {
            const selected = option.value === preference;
            const Icon = option.icon;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => {
                  setPreference(option.value);
                  setSheetOpen(false);
                }}
                className={[
                  "rounded-card px-row py-2.5 min-h-row-min w-full flex items-center justify-between gap-3 text-left transition-colors cursor-pointer",
                  selected ? "bg-accent-tint" : "bg-surface-tint hover:bg-surface-tint/80",
                ].join(" ")}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    size={20}
                    strokeWidth={1.75}
                    className={selected ? "text-accent-text shrink-0" : "text-secondary shrink-0"}
                    aria-hidden="true"
                  />
                  <span className="flex flex-col">
                    <span className="text-body-strong text-primary">{option.label}</span>
                    <span className="text-label text-secondary">{option.description}</span>
                  </span>
                </div>
                {selected && (
                  <Check
                    size={18}
                    strokeWidth={2}
                    className="text-accent-text shrink-0"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </BottomSheet>
    </>
  );
}
