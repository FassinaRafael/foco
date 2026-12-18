import type { NewAttachmentFile } from "../data/repositories/attachmentsRepo";
import { PHOTO_QUALITY, fitWithin, jpegName, shouldShrinkPhoto } from "../domain/attachments";

export type PreparedFile = NewAttachmentFile;

interface Decoded {
  source: CanvasImageSource;
  width: number;
  height: number;
  close: () => void;
}

async function decode(file: Blob): Promise<Decoded | null> {
  if (typeof createImageBitmap !== "function") return null;
  try {
    const bitmap = await createImageBitmap(file);
    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      close: () => bitmap.close(),
    };
  } catch {
    return null;
  }
}

function toJpeg(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), "image/jpeg", PHOTO_QUALITY);
    } catch {
      resolve(null);
    }
  });
}

/**
 * Shrinks a photo to at most 2000 px on its longest side, as a JPEG, before it is stored.
 * Anything else, or a photo the browser cannot redraw, is kept exactly as it came.
 */
export async function prepareFile(file: File): Promise<PreparedFile> {
  const original = async (): Promise<PreparedFile> => ({
    name: file.name,
    type: file.type,
    data: await file.arrayBuffer(),
  });
  const decoded = await decode(file);
  if (!decoded) return original();
  try {
    if (!shouldShrinkPhoto(file.type, file.size, decoded.width, decoded.height)) return original();
    const size = fitWithin(decoded.width, decoded.height);
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext("2d");
    if (!context) return original();
    // A PNG with see-through parts would turn black as a JPEG: lay it on white.
    context.fillStyle = "white";
    context.fillRect(0, 0, size.width, size.height);
    context.drawImage(decoded.source, 0, 0, size.width, size.height);
    const blob = await toJpeg(canvas);
    if (!blob || blob.size >= file.size) return original();
    return { name: jpegName(file.name), type: "image/jpeg", data: await blob.arrayBuffer() };
  } finally {
    decoded.close();
  }
}
