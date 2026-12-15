import { useId } from "react";
import { Card } from "../ui/Card";
import { Chip } from "../ui/Chip";

export interface HabitFormProjectOption {
  id: string;
  name: string;
}

interface ProjectFieldProps {
  projects: readonly HabitFormProjectOption[];
  value: string | undefined;
  onChange: (projectId: string | undefined) => void;
}

/** "Projeto" chips of the habit form: none or one of the given projects. Hidden without projects. */
export function ProjectField({ projects, value, onChange }: ProjectFieldProps) {
  const headingId = useId();
  if (projects.length === 0) return null;

  return (
    <Card as="article" className="flex flex-col gap-3">
      <h2 id={headingId} className="text-label text-secondary">
        Projeto
      </h2>
      <div role="group" aria-labelledby={headingId} className="flex flex-wrap items-center gap-2">
        <Chip selected={!value} onClick={() => onChange(undefined)}>
          Nenhum
        </Chip>
        {projects.map((project) => (
          <Chip
            key={project.id}
            selected={value === project.id}
            onClick={() => onChange(project.id)}
            className="max-w-full min-w-0 [&>span]:truncate"
          >
            {project.name}
          </Chip>
        ))}
      </div>
    </Card>
  );
}
