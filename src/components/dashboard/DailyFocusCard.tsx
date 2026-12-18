import { Zap } from "lucide-react";
import { Link } from "react-router";
import { CountUp } from "../ui/CountUp";
import { ProgressBar } from "../ui/ProgressBar";
import { DashboardCard } from "./DashboardCard";
import { useDashboardMoment } from "./dashboardMoment";

export interface DailyFocusCardProps {
  dateSubtitle: string;
  headline: string;
  subline: string | null;
  done: number;
  total: number;
  percent: number;
  hasActiveSession: boolean;
  canFocus: boolean;
  onFocus: () => void;
}

/** Today's planned items summary with segmented progress and quick focus launch. */
export function DailyFocusCard({
  dateSubtitle,
  headline,
  subline,
  done,
  total,
  percent,
  hasActiveSession,
  canFocus,
  onFocus,
}: DailyFocusCardProps) {
  const moment = useDashboardMoment();
  return (
    <DashboardCard
      icon={Zap}
      title="Foco do dia"
      subtitle={dateSubtitle}
      headingId="dashboard-daily-focus"
    >
      <div className="flex flex-col gap-0.5">
        <p className="text-body-strong text-primary">{headline}</p>
        {subline && <p className="text-label text-secondary">{subline}</p>}
      </div>

      {total > 0 && (
        <div className="flex items-center gap-3">
          <ProgressBar
            value={percent}
            segments={{ done, total }}
            label={`Progresso de hoje: ${done} de ${total}`}
            className="flex-1"
            animateIn={moment}
          />
          <span className="text-label text-primary tabular-nums shrink-0">
            <CountUp value={done} enabled={moment} />/{total}
          </span>
        </div>
      )}

      {(hasActiveSession || canFocus) && (
        <div className="flex items-center">
          {hasActiveSession ? (
            <Link
              to="/"
              className="min-h-touch px-4 rounded-button bg-accent hover:bg-accent-pressed text-white text-body-strong inline-flex items-center justify-center transition-[transform,background-color] active:scale-[0.98]"
            >
              Ver foco
            </Link>
          ) : (
            <button
              type="button"
              onClick={onFocus}
              className="min-h-touch px-4 rounded-button bg-accent hover:bg-accent-pressed text-white text-body-strong inline-flex items-center justify-center transition-[transform,background-color] active:scale-[0.98] cursor-pointer"
            >
              Focar
            </button>
          )}
        </div>
      )}
    </DashboardCard>
  );
}
