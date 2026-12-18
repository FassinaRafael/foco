import { describe, expect, it } from "vitest";
import { nextPageMove } from "./pageMove";

describe("nextPageMove", () => {
  it("keeps the side-of-the-tab move between tabs", () => {
    expect(nextPageMove({ fromTab: 0, toTab: 4, navigationType: "PUSH", current: "" })).toBe(
      "moment-page-from-right",
    );
    expect(nextPageMove({ fromTab: 4, toTab: 1, navigationType: "POP", current: "" })).toBe(
      "moment-page-from-left",
    );
  });

  it("steps forward into a detail screen and back out of it", () => {
    expect(nextPageMove({ fromTab: 3, toTab: -1, navigationType: "PUSH", current: "" })).toBe(
      "animate-page-forward",
    );
    expect(
      nextPageMove({
        fromTab: -1,
        toTab: 3,
        navigationType: "POP",
        current: "animate-page-forward",
      }),
    ).toBe("animate-page-back");
    // A "Voltar" link is a push, but it still goes back up to the tab.
    expect(nextPageMove({ fromTab: -1, toTab: 0, navigationType: "PUSH", current: "" })).toBe(
      "animate-page-back",
    );
  });

  it("alternates names between detail screens so the move restarts", () => {
    expect(
      nextPageMove({
        fromTab: -1,
        toTab: -1,
        navigationType: "PUSH",
        current: "animate-page-forward",
      }),
    ).toBe("animate-page-forward-alt");
    expect(
      nextPageMove({
        fromTab: -1,
        toTab: -1,
        navigationType: "PUSH",
        current: "animate-page-forward-alt",
      }),
    ).toBe("animate-page-forward");
    expect(
      nextPageMove({ fromTab: -1, toTab: -1, navigationType: "POP", current: "animate-page-back" }),
    ).toBe("animate-page-back-alt");
  });

  it("leaves a replace between detail screens alone (a new note getting its id)", () => {
    expect(
      nextPageMove({
        fromTab: -1,
        toTab: -1,
        navigationType: "REPLACE",
        current: "animate-page-forward",
      }),
    ).toBe("animate-page-forward");
  });
});
