/// <reference types="node" />
// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { NOTIFICATION_BADGE } from "./reminderNotification";

/** RGBA bytes of the top-left pixel and the PNG color type of a file in public/. */
function readCorner(publicPath: string): { colorType: number | undefined; corner: Buffer } {
  const png = readFileSync(new URL(`../../public${publicPath}`, import.meta.url));
  const chunks: Buffer[] = [];
  for (let at = 8; at < png.length;) {
    const length = png.readUInt32BE(at);
    if (png.toString("ascii", at + 4, at + 8) === "IDAT") {
      chunks.push(png.subarray(at + 8, at + 8 + length));
    }
    at += length + 12;
  }
  // Byte 0 is the row filter; for the first pixel of the first row every filter adds zero.
  return { colorType: png[25], corner: inflateSync(Buffer.concat(chunks)).subarray(1, 5) };
}

// Android paints the notification badge from its alpha channel only: an opaque PNG becomes a
// white square in the status bar.
describe("notification badge", () => {
  it("is an RGBA PNG that is transparent around the glyph", () => {
    const { colorType, corner } = readCorner(NOTIFICATION_BADGE);
    expect(colorType).toBe(6);
    expect(corner[3]).toBe(0);
  });
});
