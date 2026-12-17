import { Bell } from "lucide-react";
import { useState } from "react";
import { Section } from "../../components/ui/Section";
import { Switch } from "../../components/ui/Switch";
import {
  areNotificationsEnabled,
  disableNotifications,
  enableNotifications,
} from "../../data/reminderSync";
import { getPushStatus, type PushStatus } from "../../lib/push";
import { useToday } from "../../lib/useNow";

interface Message {
  text: string;
  tone: "info" | "error";
}

export function NotificationsSection() {
  const today = useToday();
  const [status, setStatus] = useState<PushStatus>(getPushStatus);
  const [enabled, setEnabled] = useState(() => areNotificationsEnabled() && status === "granted");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);

  async function handleChange(next: boolean) {
    setBusy(true);
    setMessage(null);
    try {
      if (next) {
        const result = await enableNotifications(today);
        setStatus(getPushStatus());
        if (result === "enabled") {
          setEnabled(true);
          setMessage({
            tone: "info",
            text: "Pronto. Os lembretes de hábitos e tarefas vão chegar aqui.",
          });
        } else if (result === "denied") {
          setMessage({ tone: "error", text: "Permissão negada pelo navegador." });
        }
      } else {
        await disableNotifications();
        setEnabled(false);
        setMessage({ tone: "info", text: "Lembretes desativados neste aparelho." });
      }
    } catch {
      setMessage({
        tone: "error",
        text: next
          ? "Não foi possível ativar. Confira a conexão e tente de novo."
          : "Não foi possível desativar. Confira a conexão e tente de novo.",
      });
    } finally {
      setBusy(false);
    }
  }

  const hint =
    status === "unsupported"
      ? "Este navegador não recebe notificações. No Android, instale o app pelo Chrome."
      : status === "denied"
        ? "Notificações bloqueadas. Libere nas permissões do site no navegador."
        : "Avisa no horário dos hábitos e das tarefas com lembrete, mesmo com o app fechado. Pode atrasar até 15 min.";

  return (
    <div className="flex flex-col gap-1.5">
      <Section label="Notificações">
        <div className="bg-surface rounded-card pl-row pr-2 py-1 min-h-row-min shadow-hairline flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Bell
              size={20}
              strokeWidth={1.75}
              className="text-secondary shrink-0"
              aria-hidden="true"
            />
            <span className="text-body text-primary">Lembretes de hábitos e tarefas</span>
          </div>
          <Switch
            checked={enabled}
            onChange={(next) => void handleChange(next)}
            label="Lembretes de hábitos e tarefas"
            disabled={busy || status === "unsupported" || (status === "denied" && !enabled)}
          />
        </div>
      </Section>
      <span className="text-label text-secondary pl-2.5">{hint}</span>
      {message && (
        <p
          role={message.tone === "error" ? "alert" : "status"}
          className={[
            "text-label pl-2.5",
            message.tone === "error" ? "text-danger" : "text-accent-text",
          ].join(" ")}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
