import { afterEach, describe, expect, it } from "vitest";
import {
  formatProjectsSearch,
  parseProjectsFilters,
  projectsListPath,
  rememberProjectsSearch,
} from "./projectsUrl";

afterEach(() => sessionStorage.clear());

describe("projects filters in the address", () => {
  it("reads the default when there is nothing or something unknown", () => {
    expect(parseProjectsFilters(new URLSearchParams(""))).toEqual({
      status: "active",
      area: "all",
    });
    expect(parseProjectsFilters(new URLSearchParams("status=toString&area="))).toEqual({
      status: "active",
      area: "all",
    });
  });

  it("round-trips status and area", () => {
    const search = formatProjectsSearch({ status: "archived", area: "faculdade" });
    expect(search).toBe("?status=arquivados&area=faculdade");
    expect(parseProjectsFilters(new URLSearchParams(search))).toEqual({
      status: "archived",
      area: "faculdade",
    });
    expect(formatProjectsSearch({ status: "active", area: "all" })).toBe("");
  });

  it("sends the back arrow to the last list address of the session", () => {
    expect(projectsListPath()).toBe("/projetos");
    rememberProjectsSearch("?status=arquivados");
    expect(projectsListPath()).toBe("/projetos?status=arquivados");
    rememberProjectsSearch("");
    expect(projectsListPath()).toBe("/projetos");
  });
});
