import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { Section } from "../../components/ui/Section";
import { SegmentedControl } from "../../components/ui/SegmentedControl";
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

  const current = THEME_OPTIONS.find((item) => item.value === preference) ?? THEME_OPTIONS[0]!;
  const CurrentIcon = current.icon;

  return (
    <Section label="Aparência">
      <div className="bg-surface rounded-card px-row py-3 shadow-hairline flex flex-col gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <CurrentIcon
            size={20}
            strokeWidth={1.75}
            className="text-secondary shrink-0"
            aria-hidden="true"
          />
          <div className="flex flex-col min-w-0">
            <span className="text-body text-primary">Tema</span>
            <span className="text-label text-secondary">{current.description}</span>
          </div>
        </div>
        <SegmentedControl
          role="radiogroup"
          ariaLabel="Tema"
          value={preference}
          onChange={setPreference}
          options={THEME_OPTIONS}
          className="w-full [&>button]:flex-1"
        />
      </div>
    </Section>
  );
}
