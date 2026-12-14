import { Calendar, ChevronRight, Download, Info, Sparkles, Sun, Upload } from "lucide-react";
import { useState } from "react";
import { BackHeader } from "../../components/ui/BackHeader";
import { ScreenTitle } from "../../components/ui/ScreenTitle";
import { Section } from "../../components/ui/Section";
import { Tag } from "../../components/ui/Tag";
import { useIsDatabaseEmpty } from "../../data/hooks/useCollections";
import { loadSeed } from "../../data/seed";
import { useToday } from "../../lib/useNow";

export function SettingsPage() {
  const [feedback, setFeedback] = useState<string | null>(null);
  const isEmpty = useIsDatabaseEmpty();
  const today = useToday();

  async function handleLoadExample() {
    const loaded = await loadSeed(today);
    setFeedback(loaded ? "Dados de exemplo carregados." : "Já existem dados; nada foi alterado.");
  }

  return (
    <div className="flex flex-1 flex-col gap-section">
      <div className="flex items-center gap-2">
        <BackHeader backTo="/" backLabel="Voltar para Hoje" />
        <ScreenTitle>Ajustes</ScreenTitle>
      </div>

      <Section label="Aparência">
        <div className="bg-surface rounded-card px-row py-2.5 min-h-row-min flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Sun
              size={20}
              strokeWidth={1.75}
              className="text-secondary shrink-0"
              aria-hidden="true"
            />
            <span className="text-body text-primary">Tema</span>
          </div>
          <span className="text-body text-secondary">Claro</span>
        </div>
      </Section>

      <div className="flex flex-col gap-1.5">
        <Section label="Dados">
          <button
            type="button"
            onClick={() => setFeedback("Exportação chega na próxima etapa.")}
            className="bg-surface rounded-card px-row py-2.5 min-h-row-min w-full flex items-center justify-between gap-3 text-left hover:bg-surface/80 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Download
                size={20}
                strokeWidth={1.75}
                className="text-secondary shrink-0"
                aria-hidden="true"
              />
              <span className="text-body text-primary">Exportar backup (JSON)</span>
            </div>
            <ChevronRight
              size={16}
              strokeWidth={1.75}
              className="text-secondary shrink-0"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => setFeedback("Importação chega na próxima etapa.")}
            className="bg-surface rounded-card px-row py-2.5 min-h-row-min w-full flex items-center justify-between gap-3 text-left hover:bg-surface/80 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Upload
                size={20}
                strokeWidth={1.75}
                className="text-secondary shrink-0"
                aria-hidden="true"
              />
              <span className="text-body text-primary">Importar backup</span>
            </div>
            <ChevronRight
              size={16}
              strokeWidth={1.75}
              className="text-secondary shrink-0"
              aria-hidden="true"
            />
          </button>
          {isEmpty && (
            <button
              type="button"
              onClick={() => void handleLoadExample()}
              className="bg-surface rounded-card px-row py-2.5 min-h-row-min w-full flex items-center justify-between gap-3 text-left hover:bg-surface/80 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Sparkles
                  size={20}
                  strokeWidth={1.75}
                  className="text-secondary shrink-0"
                  aria-hidden="true"
                />
                <span className="text-body text-primary">Carregar dados de exemplo</span>
              </div>
              <ChevronRight
                size={16}
                strokeWidth={1.75}
                className="text-secondary shrink-0"
                aria-hidden="true"
              />
            </button>
          )}
        </Section>
        {feedback && (
          <p role="status" className="text-label text-accent-pressed pl-2.5">
            {feedback}
          </p>
        )}
      </div>

      <Section label="Agenda">
        <div className="bg-surface rounded-card px-row py-2.5 min-h-row-min flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Calendar
              size={20}
              strokeWidth={1.75}
              className="text-secondary shrink-0"
              aria-hidden="true"
            />
            <span className="text-body text-primary">Conectar Google Calendar</span>
          </div>
          <Tag tone="neutral">Em breve</Tag>
        </div>
      </Section>

      <Section label="Sobre">
        <div className="bg-surface rounded-card px-row py-2.5 min-h-row-min flex items-center gap-3">
          <Info
            size={20}
            strokeWidth={1.75}
            className="text-secondary shrink-0"
            aria-hidden="true"
          />
          <span className="text-body text-primary">Versão 0.1.0</span>
        </div>
      </Section>

      <div className="pt-2 flex justify-center">
        <button
          type="button"
          onClick={() =>
            setFeedback("Apagar dados chega junto com o backup, para não perder nada sem querer.")
          }
          className="min-h-touch px-4 rounded-button text-body-strong text-secondary hover:bg-surface-tint inline-flex items-center justify-center transition-colors cursor-pointer"
        >
          Apagar todos os dados
        </button>
      </div>
    </div>
  );
}
