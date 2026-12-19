import { Library } from "lucide-react";
import { useState } from "react";
import { useToast } from "../../app/toastContext";
import { BottomSheet } from "../../components/ui/BottomSheet";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Section } from "../../components/ui/Section";
import {
  requestVaultSync,
  sendVaultNow,
  useVaultPendingCount,
  useVaultSyncStatus,
} from "../../data/hooks/useVaultSync";
import { nowIso } from "../../data/repositories/clock";
import { clearVaultLinks } from "../../data/repositories/vaultLinksRepo";
import { VaultError, checkRepo, parseRepo } from "../../lib/githubVault";
import { useToday } from "../../lib/useNow";
import {
  connectVault,
  disconnectVault,
  getVaultSettings,
  useVaultSettings,
} from "../../lib/vaultStore";
import { formatVaultSentAt } from "../formatters";
import { SettingsRow } from "./SettingsRow";

/** The vault the link was made for; the field starts with it. */
export const DEFAULT_VAULT_REPO = "FassinaRafael/vaultBiblioteca";

function repoName(repo: string): string {
  return repo.split("/")[1] ?? repo;
}

function pendingLine(count: number, waiting: boolean, sending: boolean): string | undefined {
  if (count === 0) return undefined;
  const notes = count === 1 ? "1 nota" : `${count} notas`;
  if (waiting) return `${notes} esperando internet`;
  if (sending) return `Enviando ${notes}`;
  return `${notes} para enviar`;
}

/** Ajustes → Obsidian: link the notes to the Obsidian vault through GitHub. */
export function ObsidianSection() {
  const settings = useVaultSettings();
  const status = useVaultSyncStatus();
  const pending = useVaultPendingCount() ?? 0;
  const today = useToday();
  const showToast = useToast();
  const [sheetOpen, setSheetOpen] = useState(false);

  const sendNow = async () => {
    const outcome = await sendVaultNow();
    // A refused key or another problem already shows in red under the card.
    if (outcome.kind === "sent") {
      showToast({
        message:
          outcome.count === 1
            ? "Enviei 1 nota para o vault."
            : `Enviei ${outcome.count} notas para o vault.`,
      });
    } else if (outcome.kind === "nothing") {
      // The foco sends by itself a few seconds after each edit, so a note is often already there.
      showToast({
        message: getVaultSettings()?.lastSentAt
          ? "Tudo já está no vault. O foco envia sozinho alguns segundos depois de cada edição."
          : "Nada novo para enviar. Só vão notas criadas ou editadas depois de ligar.",
      });
    } else if (outcome.kind === "waiting") {
      showToast({ message: "Sem conexão com o GitHub agora. Tento de novo sozinho." });
    }
  };

  const disconnect = () => {
    disconnectVault();
    showToast({ message: "Desligado do Obsidian. As notas ficam só no foco." });
  };

  let body;
  if (!settings) {
    body = (
      <>
        <Section label="Obsidian">
          <SettingsRow
            icon={Library}
            label="Ligar ao Obsidian"
            onClick={() => setSheetOpen(true)}
          />
        </Section>
        <span className="text-label text-secondary pl-2.5">
          Suas notas novas vão para a Inbox do vault, pelo GitHub.
        </span>
      </>
    );
  } else {
    const line = pendingLine(pending, status.waiting, status.sending);
    body = (
      <>
        <Section label="Obsidian">
          <div className="bg-surface rounded-card px-row py-2.5 min-h-row-min shadow-hairline flex flex-col gap-2">
            <div className="flex items-center gap-3">
              <Library
                size={20}
                strokeWidth={1.75}
                className="text-secondary shrink-0"
                aria-hidden="true"
              />
              <span className="flex flex-col">
                <span className="text-body text-primary">Ligado ao {repoName(settings.repo)}</span>
                <span className="text-label text-secondary">
                  {settings.lastSentAt
                    ? `Último envio: ${formatVaultSentAt(settings.lastSentAt, today)}`
                    : "Nenhuma nota enviada ainda."}
                  {line ? ` · ${line}` : ""}
                </span>
              </span>
            </div>
            <div className="flex flex-wrap justify-end gap-1">
              {settings.authError ? (
                <Button variant="text" onClick={() => setSheetOpen(true)}>
                  Trocar chave
                </Button>
              ) : (
                <Button variant="text" onClick={() => void sendNow()}>
                  {status.sending ? "Enviando..." : "Enviar agora"}
                </Button>
              )}
              <Button variant="danger-text" onClick={disconnect}>
                Desligar
              </Button>
            </div>
          </div>
        </Section>
        {settings.authError ? (
          <p role="alert" className="text-label text-danger pl-2.5">
            Não consegui enviar: {settings.authError} As notas esperam até a chave ser trocada.
          </p>
        ) : status.problem ? (
          <p role="alert" className="text-label text-danger pl-2.5">
            Não consegui enviar: {status.problem} Vou tentar de novo na próxima mudança.
          </p>
        ) : (
          <span className="text-label text-secondary pl-2.5">
            Vão as notas criadas ou editadas depois de ligar, menos as com #private. O foco nunca
            apaga nada no vault.
          </span>
        )}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      {body}
      <ConnectVaultSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        initialRepo={settings?.repo ?? DEFAULT_VAULT_REPO}
        changingKey={Boolean(settings)}
      />
    </div>
  );
}

interface ConnectVaultSheetProps {
  open: boolean;
  onClose: () => void;
  initialRepo: string;
  changingKey: boolean;
}

function ConnectVaultSheet({ open, onClose, initialRepo, changingKey }: ConnectVaultSheetProps) {
  const showToast = useToast();
  const [repo, setRepo] = useState(initialRepo);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setRepo(initialRepo);
      setToken("");
      setError(null);
    }
  }

  const submit = async () => {
    const parsed = parseRepo(repo);
    if (!parsed) {
      setError("Escreva o repositório como dono/nome, por exemplo FassinaRafael/vaultBiblioteca.");
      return;
    }
    const key = token.trim();
    if (!key) {
      setError("Cole a chave do GitHub.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await checkRepo({ repo: parsed, token: key });
      const previous = getVaultSettings();
      if (previous && previous.repo !== parsed) await clearVaultLinks();
      connectVault(parsed, key, nowIso());
      onClose();
      showToast({
        message: changingKey
          ? "Chave trocada. As notas que esperavam vão agora."
          : "Ligado ao Obsidian. As notas novas vão para a Inbox.",
      });
      void requestVaultSync();
    } catch (caught) {
      if (caught instanceof VaultError && caught.kind === "network") {
        setError("Sem internet agora. Tente de novo quando a conexão voltar.");
      } else if (caught instanceof VaultError) {
        setError(`${caught.message} Confira o repositório e a chave.`);
      } else {
        setError("Não foi possível testar. Tente de novo.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={changingKey ? "Trocar chave do GitHub" : "Ligar ao Obsidian"}
    >
      <div className="flex flex-col gap-4">
        <Input label="Repositório do vault" value={repo} onChange={setRepo} autoComplete="off" />
        <Input
          label="Chave do GitHub"
          type="password"
          value={token}
          onChange={setToken}
          autoComplete="off"
        />
        <details className="text-label text-secondary">
          <summary className="cursor-pointer text-accent-text">Como criar a chave</summary>
          <ol className="mt-2 flex list-decimal flex-col gap-1 pl-5">
            <li>No GitHub, abra Settings, Developer settings, Fine-grained tokens.</li>
            <li>Toque em Generate new token e escolha só o repositório do vault.</li>
            <li>Em Permissions, dê Contents: Read and write. Nada mais.</li>
            <li>Copie a chave e cole aqui. Ela fica só neste aparelho e não vai no backup.</li>
          </ol>
        </details>
        {error && (
          <p role="alert" className="text-label text-danger">
            {error}
          </p>
        )}
        <Button fullWidth onClick={() => void submit()} disabled={busy}>
          {busy ? "Testando..." : "Testar e ligar"}
        </Button>
      </div>
    </BottomSheet>
  );
}
