import { Chip } from "../ui/Chip";

export interface ReviewOption {
  value: string;
  label: string;
}

export interface ReviewTaskRowProps {
  title: string;
  /** Where the task stands: "Atrasada, há 3 dias". */
  meta: string;
  options: ReadonlyArray<ReviewOption>;
  selected: string;
  onSelect: (value: string) => void;
}

/** A task left behind on the week review, with what to do about it. */
export function ReviewTaskRow({ title, meta, options, selected, onSelect }: ReviewTaskRowProps) {
  return (
    <li className="bg-surface rounded-card shadow-hairline px-3 py-2.5 flex flex-col gap-2">
      <div className="flex min-w-0 flex-col">
        <span className="text-body text-primary break-words">{title}</span>
        <span className="text-caption text-secondary">{meta}</span>
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={`O que fazer com ${title}`}>
        {options.map((option) => (
          <Chip
            key={option.value}
            selected={selected === option.value}
            onClick={() => onSelect(option.value)}
          >
            {option.label}
          </Chip>
        ))}
      </div>
    </li>
  );
}
