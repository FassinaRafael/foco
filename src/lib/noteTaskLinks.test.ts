import { describe, expect, it } from "vitest";
import { setLinkedItemChecked } from "./noteTaskLinks";

const html =
  '<ul data-type="taskList">' +
  '<li data-checked="false" data-task-id="t-1" data-type="taskItem"><label><input type="checkbox"><span></span></label><div><p>Comprar pão</p></div></li>' +
  '<li data-checked="false" data-type="taskItem"><label><input type="checkbox"><span></span></label><div><p>Leite</p></div></li>' +
  "</ul>";

describe("setLinkedItemChecked", () => {
  it("ticks and unticks only the item linked to the task", () => {
    const ticked = setLinkedItemChecked(html, "t-1", true);
    expect(ticked).toContain('<li data-checked="true" data-task-id="t-1" data-type="taskItem">');
    expect(ticked).toContain('<li data-checked="false" data-type="taskItem">');
    expect(setLinkedItemChecked(ticked, "t-1", false)).toBe(html);
  });

  it("leaves the note as it is when no item is linked to the task", () => {
    expect(setLinkedItemChecked(html, "t-2", true)).toBe(html);
    expect(setLinkedItemChecked("<p>texto</p>", "t-1", true)).toBe("<p>texto</p>");
  });

  it("does not match an id that only starts the same way", () => {
    expect(setLinkedItemChecked(html, "t", true)).toBe(html);
  });

  it("adds the state when the item has none", () => {
    expect(
      setLinkedItemChecked('<li data-task-id="t-1" data-type="taskItem"><p>a</p></li>', "t-1", true),
    ).toBe('<li data-checked="true" data-task-id="t-1" data-type="taskItem"><p>a</p></li>');
  });
});
