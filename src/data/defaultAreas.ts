import type { Area } from "./types";

/**
 * Areas every database starts with. Their ids are the values `Project.area` had when areas
 * were a fixed list, so older projects and backups stay valid without migrating them.
 */
export const DEFAULT_AREAS: readonly Area[] = [
  { id: "faculdade", name: "Faculdade", createdAt: "2026-01-01T00:00:00.000Z" },
  { id: "estagio", name: "Estágio", createdAt: "2026-01-01T00:00:01.000Z" },
  { id: "pessoal", name: "Pessoal", createdAt: "2026-01-01T00:00:02.000Z" },
];
