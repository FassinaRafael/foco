import { ChevronRight, Download, Info, Sparkles, Upload, type LucideIcon } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";
import { BottomSheet } from "../../components/ui/BottomSheet";
import { Button } from "../../components/ui/Button";
import { ScreenTitle } from "../../components/ui/ScreenTitle";
import { Section } from "../../components/ui/Section";
import { useIsDatabaseEmpty } from "../../data/hooks/useCollections";
import {
  clearAllData,
  getLastBackupAt,
  readAllData,
  replaceAllData,
  setLastBackupAt,
} from "../../data/repositories/backupRepo";
import { loadSeed } from "../../data/seed";
import { BUILD_INFO } from "../../lib/buildInfo";
import {
  buildBackup,
  parseBackup,
  serializeBackup,
  summarizeBackup,
  type Backup,
  type BackupData,
} from "../../lib/backup";
import { toDateKey } from "../../lib/dates";
import { useToday } from "../../lib/useNow";
import { formatBuildDate, formatShortDate } from "../formatters";
import { AppearanceSection } from "./AppearanceSection";
import { AreasSection } from "./AreasSection";
import { NotificationsSection } from "./NotificationsSection";

type PendingAction = { kind: "import"; backup: Backup; fileName: string } | { kind: "clear" };

interface Feedback {
  message: string;
  tone: "info" | "error";
  /** Data before a replace/clear, so the user can undo it. */
  undo?: BackupData;
}

export function SettingsPage() {
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [lastBackupAt, setLastBackupState] = useState(getLastBackupAt);
  const fileInput = useRef<HTMLInputElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const isEmpty = useIsDatabaseEmpty();
  const today = useToday();

  async function handleLoadExample() {
    const loaded = await loadSeed(today);
    setFeedback({
      tone: "info",
      message: loaded ? "Dados de exemplo carregados." : "Já existem dados; nada foi alterado.",
    });
  }

  async function handleExport() {
    try {
      const exportedAt = new Date().toISOString();
      const data = await readAllData();
      downloadText(
        serializeBackup(buildBackup(data, exportedAt)),
        `foco-backup-${toDateKey(new Date(exportedAt))}.json`,
      );
      setLastBackupAt(exportedAt);
      setLastBackupState(exportedAt);
      setFeedback({ tone: "info", message: `Backup exportado: ${summarizeBackup(data)}.` });
    } catch {
      setFeedback({ tone: "error", message: "Não foi possível exportar o backup." });
    }
  }

  async function handleFileChosen(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // choosing the same file again must fire change
    if (!file) return;
    const result = parseBackup(await file.text());
    if (!result.ok) {
      setFeedback({ tone: "error", message: result.error });
      return;
    }
    setFeedback(null);
    setPending({ kind: "import", backup: result.backup, fileName: file.name });
  }

  async function handleConfirm() {
    if (!pending) return;
    setPending(null);
    try {
      if (pending.kind === "import") {
        const previous = await readAllData();
        await replaceAllData(pending.backup.data);
        setFeedback({
          tone: "info",
          message: `Backup importado: ${summarizeBackup(pending.backup.data)}.`,
          undo: previous,
        });
      } else {
        const previous = await clearAllData();
        setFeedback({ tone: "info", message: "Todos os dados foram apagados.", undo: previous });
      }
    } catch {
      setFeedback({ tone: "error", message: "Não foi possível concluir. Nada foi alterado." });
    }
  }

  async function handleUndo(previous: BackupData) {
    try {
      await replaceAllData(previous);
      setFeedback({ tone: "info", message: "Pronto, seus dados anteriores voltaram." });
    } catch {
      setFeedback({ tone: "error", message: "Não foi possível desfazer.", undo: previous });
    }
  }

  const undoData = feedback?.undo;

  return (
    <div className="flex flex-1 flex-col gap-section">
      <ScreenTitle>Ajustes</ScreenTitle>

      <AppearanceSection />

      <div className="flex flex-col gap-1.5">
        <Section label="Dados">
          <SettingsRow icon={Download} label="Exportar backup (JSON)" onClick={handleExport} />
          <SettingsRow
            icon={Upload}
            label="Importar backup"
            onClick={() => fileInput.current?.click()}
          />
          {isEmpty && (
            <SettingsRow
              icon={Sparkles}
              label="Carregar dados de exemplo"
              onClick={handleLoadExample}
            />
          )}
        </Section>
        <span className="text-label text-secondary pl-2.5">
          {lastBackupAt
            ? `Último backup: ${formatShortDate(lastBackupAt)}`
            : "Nenhum backup exportado neste aparelho."}
        </span>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          aria-label="Arquivo de backup"
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => void handleFileChosen(event)}
        />
        {feedback && (
          <div
            role={feedback.tone === "error" ? "alert" : "status"}
            className="flex items-center justify-between gap-2 pl-2.5"
          >
            <p
              className={[
                "text-label",
                feedback.tone === "error" ? "text-urgent-text" : "text-accent-text",
              ].join(" ")}
            >
              {feedback.message}
            </p>
            {undoData && (
              <Button variant="text" onClick={() => void handleUndo(undoData)}>
                Desfazer
              </Button>
            )}
          </div>
        )}
      </div>

      <AreasSection />

      <NotificationsSection />

      <Section label="Sobre">
        <div className="bg-surface rounded-card px-row py-2.5 min-h-row-min shadow-hairline flex items-center gap-3">
          <Info
            size={20}
            strokeWidth={1.75}
            className="text-secondary shrink-0"
            aria-hidden="true"
          />
          <span className="flex flex-col">
            <span className="text-body text-primary">
              Versão {BUILD_INFO.version} · {BUILD_INFO.commit}
            </span>
            <span className="text-label text-secondary">
              Publicada em {formatBuildDate(BUILD_INFO.builtAt)}
            </span>
          </span>
        </div>
      </Section>

      {isEmpty === false && (
        <div className="pt-2 flex justify-center">
          <button
            type="button"
            onClick={() => setPending({ kind: "clear" })}
            className="min-h-touch px-4 rounded-button text-body-strong text-secondary hover:bg-surface-tint active:scale-[0.98] inline-flex items-center justify-center transition-[transform,background-color] cursor-pointer"
          >
            Apagar todos os dados
          </button>
        </div>
      )}

      <BottomSheet
        open={pending !== null}
        onClose={() => setPending(null)}
        initialFocusRef={cancelRef}
        title={pending?.kind === "import" ? "Importar backup" : "Apagar todos os dados"}
      >
        <div className="flex flex-col gap-2">
          <h2 className="text-heading text-primary">
            {pending?.kind === "import" ? "Substituir seus dados?" : "Apagar todos os dados?"}
          </h2>
          <p className="text-body text-secondary">
            {pending?.kind === "import"
              ? `Os dados atuais serão trocados pelos de "${pending.fileName}" (${summarizeBackup(pending.backup.data)}).`
              : "Tarefas, projetos, notas, hábitos e agenda deste aparelho serão apagados."}{" "}
            Você poderá desfazer logo em seguida; depois disso, só com um backup.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <Button fullWidth onClick={() => void handleConfirm()}>
            {pending?.kind === "import" ? "Substituir dados" : "Apagar tudo"}
          </Button>
          <Button ref={cancelRef} variant="secondary" fullWidth onClick={() => setPending(null)}>
            Cancelar
          </Button>
        </div>
      </BottomSheet>
    </div>
  );
}

interface SettingsRowProps {
  icon: LucideIcon;
  label: string;
  onClick: () => Promise<void> | void;
}

function SettingsRow({ icon: Icon, label, onClick }: SettingsRowProps) {
  return (
    <button
      type="button"
      onClick={() => void onClick()}
      className="bg-surface rounded-card px-row py-2.5 min-h-row-min w-full shadow-hairline flex items-center justify-between gap-3 text-left hover:bg-surface/80 active:scale-[0.99] transition-[transform,background-color] cursor-pointer"
    >
      <div className="flex items-center gap-3">
        <Icon size={20} strokeWidth={1.75} className="text-secondary shrink-0" aria-hidden="true" />
        <span className="text-body text-primary">{label}</span>
      </div>
      <ChevronRight
        size={16}
        strokeWidth={1.75}
        className="text-secondary shrink-0"
        aria-hidden="true"
      />
    </button>
  );
}

/** Saves text as a file through a temporary link (works offline, no server). */
function downloadText(text: string, fileName: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
