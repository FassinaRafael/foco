import { describe, expect, it } from "vitest";
import { computeProgress } from "./progress";
import { isProjectDelivered, projectDeadline } from "./projectDeadline";

const TODAY = "2026-12-16";
const half = computeProgress([{ done: true }, { done: false }]);
const full = computeProgress([{ done: true }, { done: true }]);
const empty = computeProgress([]);

describe("isProjectDelivered", () => {
  it("needs at least one task and all of them done", () => {
    expect(isProjectDelivered(full)).toBe(true);
    expect(isProjectDelivered(half)).toBe(false);
    expect(isProjectDelivered(empty)).toBe(false);
  });
});

describe("projectDeadline", () => {
  it("is archived for an archived project, even when delivered or late", () => {
    expect(projectDeadline({ status: "archived", dueDate: "2026-12-01" }, half, TODAY)).toBe(
      "archived",
    );
    expect(projectDeadline({ status: "archived" }, full, TODAY)).toBe("archived");
  });

  it("is none without a due date", () => {
    expect(projectDeadline({ status: "active" }, half, TODAY)).toBe("none");
    expect(projectDeadline({ status: "active" }, full, TODAY)).toBe("none");
  });

  it("is delivered at 100%, even past the date", () => {
    expect(projectDeadline({ status: "active", dueDate: "2026-12-10" }, full, TODAY)).toBe(
      "delivered",
    );
  });

  it("is urgent when open and due today or earlier", () => {
    expect(projectDeadline({ status: "active", dueDate: TODAY }, half, TODAY)).toBe("urgent");
    expect(projectDeadline({ status: "active", dueDate: "2026-12-15" }, half, TODAY)).toBe(
      "urgent",
    );
    expect(projectDeadline({ status: "active", dueDate: "2026-12-15" }, empty, TODAY)).toBe(
      "urgent",
    );
  });

  it("is upcoming when open and due later", () => {
    expect(projectDeadline({ status: "active", dueDate: "2026-12-17" }, half, TODAY)).toBe(
      "upcoming",
    );
  });
});
