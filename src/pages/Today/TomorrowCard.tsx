import { ChevronRight } from "lucide-react";
import { Link } from "react-router";
import { Card } from "../../components/ui/Card";
import type { TomorrowPreview } from "../../domain/tomorrowPreview";
import { formatTomorrowSummary } from "../formatters";

/** Hoje → "Amanhã": what is already planned, shown when today is empty or closed. */
export function TomorrowCard({ preview }: { preview: TomorrowPreview }) {
  return (
    <Card as="article" className="rounded-section flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-body-strong text-primary">Amanhã</h2>
        <Link
          to={`/agenda?data=${preview.day}`}
          className="min-h-touch -my-2 px-1 inline-flex items-center gap-0.5 text-label text-accent-text hover:text-accent-pressed transition-colors"
        >
          Ver na agenda
          <ChevronRight size={14} strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </div>
      <p className="text-label text-secondary">{formatTomorrowSummary(preview)}</p>
      {preview.taskTitles.length > 0 && (
        <ul className="flex flex-col gap-1 text-body text-primary">
          {preview.taskTitles.map((title, index) => (
            <li key={index} className="break-words">
              {title}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
