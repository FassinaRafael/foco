import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export type TagTone = "neutral" | "project" | "urgent" | "milestone" | "positive";

export interface TagProps {
  children: ReactNode;
  tone?: TagTone;
  dot?: boolean;
  icon?: LucideIcon;
  className?: string;
}

const TONE_CLASSES: Record<TagTone, string> = {
  neutral: "bg-surface-tint text-secondary",
  project: "bg-accent-tint text-accent-text",
  urgent: "bg-urgent-bg text-urgent-text",
  milestone: "bg-milestone-tint text-milestone-text",
  positive: "bg-positive-tint text-positive-text",
};

export function Tag({ children, tone = "neutral", dot = false, icon: Icon, className }: TagProps) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1.25 shrink-0 rounded-tag px-2 py-0.75 text-caption font-semibold",
        TONE_CLASSES[tone],
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {dot && <span className="size-1.25 rounded-full bg-current shrink-0" aria-hidden="true" />}
      {Icon && <Icon size={12} strokeWidth={2} aria-hidden="true" />}
      {children}
    </span>
  );
}
