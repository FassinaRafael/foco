import { CalendarCheck, FolderKanban, NotebookPen, Repeat, type LucideIcon } from "lucide-react";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { ScreenTitle } from "../ui/ScreenTitle";

export interface WelcomeProps {
  onStart: () => void;
  onLoadExamples: () => void;
  onRestore: () => void;
  /** Disables the actions while example data loads. */
  busy?: boolean;
}

const AREAS: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: CalendarCheck, title: "Hoje", text: "Tarefas, agenda e hábitos do dia, num lugar só." },
  { icon: FolderKanban, title: "Projetos", text: "Faculdade, estágio e pessoal, com progresso." },
  { icon: NotebookPen, title: "Notas", text: "Ideias soltas ou ligadas a um projeto." },
  { icon: Repeat, title: "Hábitos", text: "Sequências e lembrete no horário certo." },
];

/** First-open screen: what the app does and how to start. */
export function Welcome({ onStart, onLoadExamples, onRestore, busy = false }: WelcomeProps) {
  return (
    <div className="flex flex-1 flex-col gap-section">
      <header className="flex flex-col gap-3">
        <div className="flex items-center gap-3.5">
          <img
            src="/icons/favicon.svg"
            alt=""
            className="size-12 rounded-card shadow-fab shrink-0"
          />
          <ScreenTitle>Boas-vindas ao Foco</ScreenTitle>
        </div>
        <p className="text-body text-secondary">
          Seus dados ficam só neste aparelho, sem conta. Exporte um backup de vez em quando nos
          Ajustes.
        </p>
      </header>

      <Card as="article" className="rounded-section flex flex-col gap-4">
        {AREAS.map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex items-start gap-3.5">
            <span className="size-10 shrink-0 rounded-button bg-accent-tint text-accent-text inline-flex items-center justify-center">
              <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="flex flex-col gap-0.5">
              <span className="text-body-strong text-primary">{title}</span>
              <span className="text-label text-secondary">{text}</span>
            </span>
          </div>
        ))}
      </Card>

      <div className="mt-auto flex flex-col gap-2 pt-1">
        <Button fullWidth onClick={onStart} disabled={busy}>
          Começar
        </Button>
        <Button variant="secondary" fullWidth onClick={onLoadExamples} disabled={busy}>
          Explorar com dados de exemplo
        </Button>
        <Button variant="text" fullWidth onClick={onRestore} disabled={busy}>
          Tenho um backup
        </Button>
      </div>
    </div>
  );
}
