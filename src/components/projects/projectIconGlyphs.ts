import {
  BookOpen,
  Briefcase,
  Code,
  Dumbbell,
  FlaskConical,
  Folder,
  GraduationCap,
  Heart,
  House,
  Music,
  Palette,
  Plane,
  type LucideIcon,
} from "lucide-react";
import type { ProjectIcon } from "../../domain/projectIcons";

/** Glyph and accessible name of each project icon. */
export const PROJECT_ICON_GLYPHS: Record<ProjectIcon, { icon: LucideIcon; label: string }> = {
  folder: { icon: Folder, label: "Pasta" },
  book: { icon: BookOpen, label: "Livro" },
  graduation: { icon: GraduationCap, label: "Formatura" },
  briefcase: { icon: Briefcase, label: "Maleta" },
  code: { icon: Code, label: "Código" },
  flask: { icon: FlaskConical, label: "Laboratório" },
  palette: { icon: Palette, label: "Arte" },
  music: { icon: Music, label: "Música" },
  dumbbell: { icon: Dumbbell, label: "Treino" },
  heart: { icon: Heart, label: "Saúde" },
  home: { icon: House, label: "Casa" },
  plane: { icon: Plane, label: "Viagem" },
};
