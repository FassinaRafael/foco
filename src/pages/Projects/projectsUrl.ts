import type { ProjectStatus } from "../../data/types";

/**
 * Filters of Projetos live in the address (`/projetos?status=arquivados&area=<id>`), so the
 * back arrow of a project brings the list back as it was. The last list address of the
 * session is kept for that arrow.
 */

export interface ProjectsFilters {
  status: ProjectStatus;
  /** Area id, or "all". */
  area: string;
}

const STATUS_PARAM = "status";
const AREA_PARAM = "area";
const ARCHIVED_VALUE = "arquivados";
const STORAGE_KEY = "foco:projects-list-search";

export function parseProjectsFilters(params: URLSearchParams): ProjectsFilters {
  const status: ProjectStatus = params.get(STATUS_PARAM) === ARCHIVED_VALUE ? "archived" : "active";
  const area = params.get(AREA_PARAM);
  return { status, area: area && area.length > 0 ? area : "all" };
}

/** Search string for the filters ("" for the default: active, every area). */
export function formatProjectsSearch(filters: ProjectsFilters): string {
  const params = new URLSearchParams();
  if (filters.status === "archived") params.set(STATUS_PARAM, ARCHIVED_VALUE);
  if (filters.area !== "all") params.set(AREA_PARAM, filters.area);
  const search = params.toString();
  return search ? `?${search}` : "";
}

export function rememberProjectsSearch(search: string): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, search);
  } catch {
    // Private mode or storage off: the arrow falls back to the plain list.
  }
}

/** Where a project's back arrow goes: the list with the filters it was left with. */
export function projectsListPath(): string {
  let search: string | null = null;
  try {
    search = sessionStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage off: the plain list.
  }
  return search?.startsWith("?") ? `/projetos${search}` : "/projetos";
}
