import type { ReactNode } from "react";

export type TagTone = "neutral" | "project" | "urgent";

export interface TagProps {
  children: ReactNode;
  tone?: TagTone;
  className?: string;
}

const TONE_CLASSES: Record<TagTone, string> = {
  neutral: "bg-surface-tint text-secondary",
  project: "bg-accent-tint text-accent-pressed",
  urgent: "bg-urgent-bg text-urgent-text",
};

export function Tag({ children, tone = "neutral", className }: TagProps) {
  return (
    <span
      className={[
        "inline-flex items-center shrink-0 rounded-tag px-2 py-0.75 text-caption font-semibold",
        TONE_CLASSES[tone],
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </span>
  );
}
