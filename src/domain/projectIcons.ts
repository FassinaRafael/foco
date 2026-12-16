/**
 * Icons a project can have. A fixed set of keys keeps the color system intact (projects get
 * an icon, never a color) and lets the backup validate the field.
 */
export const PROJECT_ICONS = [
  "folder",
  "book",
  "graduation",
  "briefcase",
  "code",
  "flask",
  "palette",
  "music",
  "dumbbell",
  "heart",
  "home",
  "plane",
] as const;

export type ProjectIcon = (typeof PROJECT_ICONS)[number];

/** The icon of a project with none set. */
export const DEFAULT_PROJECT_ICON: ProjectIcon = "folder";

export function isProjectIcon(value: unknown): value is ProjectIcon {
  return typeof value === "string" && (PROJECT_ICONS as readonly string[]).includes(value);
}
