/** Browser-side image checks and downscaling before upload. */

const ACCEPTED = ["image/png", "image/jpeg", "image/webp"];
export const IMAGE_ACCEPT = ACCEPTED.join(",");
const MAX_INPUT_BYTES = 25 * 1024 * 1024;

export class ImageError extends Error {}

export type PreparedImage = { blob: Blob; width: number; height: number; mimeType: "image/webp" | "image/jpeg" | "image/png" };

/** Scale factor-limited size that keeps the aspect ratio and never enlarges. */
export function fitWithin(width: number, height: number, max: number) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export function checkImageFile(file: { type: string; size: number }) {
  if (!ACCEPTED.includes(file.type)) throw new ImageError("Use a JPG, PNG or WebP image.");
  if (file.size > MAX_INPUT_BYTES) throw new ImageError("That image is over 25 MB. Choose a smaller one.");
}

/** Re-encoding also strips metadata such as the photo's GPS location. */
export async function prepareImage(file: File, max: number): Promise<PreparedImage> {
  checkImageFile(file);
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new ImageError("That file couldn't be read as an image.");
  }
  const { width, height } = fitWithin(bitmap.width, bitmap.height, max);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new ImageError("Your browser couldn't process that image.");
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.86));
  if (!blob) throw new ImageError("Your browser couldn't process that image.");
  // Browsers that can't encode WebP fall back to PNG.
  return { blob, width, height, mimeType: blob.type as PreparedImage["mimeType"] };
}

export const extensionFor = (mime: PreparedImage["mimeType"]) =>
  ({ "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" })[mime];
