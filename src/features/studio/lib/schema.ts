import { z } from "zod";

/** The persisted, editable canvas document (vision_boards.canvas). */

export const FONT_KEYS = ["sans", "display", "serif", "script"] as const;
export const SHAPE_KEYS = [
  "rect",
  "circle",
  "triangle",
  "line",
  "star",
  "heart",
  "arch",
  "sparkle",
  "blob",
  "leaf",
  "sun",
  "wave",
  "tape",
] as const;
export const PATTERNS = ["none", "dots", "grid", "lines", "glow"] as const;
export const ART_IDS = [
  "sunset",
  "ocean",
  "home",
  "plant",
  "city",
  "desk",
  "road",
  "arches",
  "moon",
  "journal",
  "growth",
  "florals",
] as const;

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Colors must be #rrggbb");
const coord = z.number().finite().min(-20000).max(20000);
const size = z.number().finite().min(1).max(20000);

const imageSource = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("asset"), path: z.string().min(1).max(300) }),
  z.object({ kind: z.literal("art"), id: z.enum(ART_IDS) }),
]);

const base = {
  id: z.string().min(1).max(64),
  x: coord,
  y: coord,
  width: size,
  height: size,
  rotation: z.number().finite().min(-3600).max(3600),
  opacity: z.number().min(0).max(1),
};

export const imageElement = z.object({
  ...base,
  type: z.literal("image"),
  /** null renders an empty photo frame waiting for an upload. */
  source: imageSource.nullable(),
  radius: z.number().min(0).max(2000),
});

export const textElement = z.object({
  ...base,
  type: z.literal("text"),
  text: z.string().max(2000),
  font: z.enum(FONT_KEYS),
  fontSize: z.number().min(6).max(600),
  bold: z.boolean(),
  italic: z.boolean(),
  align: z.enum(["left", "center", "right"]),
  color,
  lineHeight: z.number().min(0.7).max(3),
});

export const shapeElement = z.object({
  ...base,
  type: z.literal("shape"),
  shape: z.enum(SHAPE_KEYS),
  fill: color,
  radius: z.number().min(0).max(2000),
});

export const canvasElement = z.discriminatedUnion("type", [imageElement, textElement, shapeElement]);

export const canvasDocSchema = z.object({
  schema: z.literal(1),
  width: z.number().int().min(200).max(4000),
  height: z.number().int().min(200).max(4000),
  background: z.object({
    color,
    pattern: z.enum(PATTERNS),
    image: imageSource.nullable(),
  }),
  elements: z.array(canvasElement).max(300, "A board can hold up to 300 elements."),
});

export type FontKey = (typeof FONT_KEYS)[number];
export type ShapeKey = (typeof SHAPE_KEYS)[number];
export type Pattern = (typeof PATTERNS)[number];
export type ArtId = (typeof ART_IDS)[number];
export type ImageSource = z.infer<typeof imageSource>;
export type ImageElement = z.infer<typeof imageElement>;
export type TextElement = z.infer<typeof textElement>;
export type ShapeElement = z.infer<typeof shapeElement>;
export type CanvasElement = z.infer<typeof canvasElement>;
export type CanvasDoc = z.infer<typeof canvasDocSchema>;
/** Signed URLs for uploaded assets, keyed by storage path. */
export type AssetUrls = Record<string, string>;

export function assetPaths(doc: CanvasDoc): string[] {
  const sources = [
    doc.background.image,
    ...doc.elements.map((e) => (e.type === "image" ? e.source : null)),
  ];
  return [...new Set(sources.flatMap((s) => (s?.kind === "asset" ? [s.path] : [])))];
}

/** Rewrites asset paths, e.g. after copying files for a duplicated board. */
export function remapAssets(doc: CanvasDoc, map: Record<string, string>): CanvasDoc {
  const remap = (s: ImageSource | null): ImageSource | null =>
    s?.kind === "asset" ? (map[s.path] ? { kind: "asset", path: map[s.path] } : null) : s;
  return {
    ...doc,
    background: { ...doc.background, image: remap(doc.background.image) },
    elements: doc.elements.map((e) => (e.type === "image" ? { ...e, source: remap(e.source) } : e)),
  };
}

export const artUrl = (id: ArtId) => `/art/${id}.svg`;

export function sourceUrl(source: ImageSource | null, urls: AssetUrls): string | null {
  if (!source) return null;
  return source.kind === "art" ? artUrl(source.id) : (urls[source.path] ?? null);
}
