import "@testing-library/jest-dom/vitest";
import "fake-indexeddb/auto";

// jsdom has no layout. ProseMirror (the note editor) asks for rects when it scrolls the
// selection into view; empty answers are enough for tests. (api/ tests run without a DOM.)
if (typeof document !== "undefined") {
  const emptyRects = () => Object.assign([], { item: () => null }) as unknown as DOMRectList;
  const emptyRect = () => new DOMRect(0, 0, 0, 0);
  for (const proto of [Element.prototype, Range.prototype, Text.prototype] as object[]) {
    const target = proto as {
      getClientRects?: () => DOMRectList;
      getBoundingClientRect?: () => DOMRect;
    };
    target.getClientRects ??= emptyRects;
    target.getBoundingClientRect ??= emptyRect;
  }
  document.elementFromPoint ??= () => null;
}
