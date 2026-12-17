import { Link } from "react-router";
import type { TextPart } from "../../domain/search";

export interface SearchResultRowProps {
  to: string;
  /** Title split into the parts that match the search and the rest. */
  title: TextPart[];
  /** Line under the title (project and date, note text...), also with its matches. */
  detail?: TextPart[];
  /** A done task: struck through. */
  done?: boolean;
}

function Parts({ parts }: { parts: TextPart[] }) {
  return parts.map((part, index) =>
    part.match ? (
      <mark key={index} className="bg-accent-tint text-accent-text rounded-sm">
        {part.text}
      </mark>
    ) : (
      part.text
    ),
  );
}

/** One result of the search: a link to the item, with the found words marked. */
export function SearchResultRow({ to, title, detail, done = false }: SearchResultRowProps) {
  return (
    <Link
      to={to}
      className="bg-surface rounded-card shadow-hairline px-3 py-2.5 flex flex-col min-w-0 hover:bg-surface-tint transition-colors"
    >
      <span
        className={[
          "text-body break-words",
          done ? "text-secondary line-through" : "text-primary",
        ].join(" ")}
      >
        <Parts parts={title} />
      </span>
      {detail && detail.length > 0 && (
        <span className="text-caption text-secondary truncate">
          <Parts parts={detail} />
        </span>
      )}
    </Link>
  );
}
