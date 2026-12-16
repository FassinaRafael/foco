import { DEFAULT_PROJECT_ICON, type ProjectIcon } from "../../domain/projectIcons";
import { PROJECT_ICON_GLYPHS } from "./projectIconGlyphs";

export interface ProjectIconGlyphProps {
  icon?: ProjectIcon;
  /** "sm": inline with a card title; "md": tile beside the detail title. */
  size?: "sm" | "md";
}

/** The project's icon in a quiet indigo tile. Decorative: the name always sits next to it. */
export function ProjectIconGlyph({
  icon = DEFAULT_PROJECT_ICON,
  size = "sm",
}: ProjectIconGlyphProps) {
  const Icon = PROJECT_ICON_GLYPHS[icon].icon;
  const box = size === "md" ? "size-10 rounded-button" : "size-7 rounded-tag";
  return (
    <span
      aria-hidden="true"
      className={`${box} shrink-0 inline-flex items-center justify-center bg-accent-tint text-accent-text`}
    >
      <Icon size={size === "md" ? 20 : 16} strokeWidth={1.75} />
    </span>
  );
}
