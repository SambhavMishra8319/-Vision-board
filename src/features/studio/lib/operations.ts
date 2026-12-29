import type { CanvasDoc, CanvasElement, ShapeKey, TextElement } from "./schema";

/** Pure document operations. Every function returns a new document. */

export const newId = () => crypto.randomUUID();

const withElements = (doc: CanvasDoc, elements: CanvasElement[]): CanvasDoc => ({ ...doc, elements });

export const addElement = (doc: CanvasDoc, element: CanvasElement) =>
  withElements(doc, [...doc.elements, element]);

export function updateElement(
  doc: CanvasDoc,
  id: string,
  patch: Partial<Omit<CanvasElement, "id" | "type">> & Record<string, unknown>,
) {
  return withElements(
    doc,
    doc.elements.map((e) => (e.id === id ? ({ ...e, ...patch, id: e.id, type: e.type } as CanvasElement) : e)),
  );
}

export const removeElement = (doc: CanvasDoc, id: string) =>
  withElements(
    doc,
    doc.elements.filter((e) => e.id !== id),
  );

export function duplicateElement(doc: CanvasDoc, id: string, copyId = newId()) {
  const index = doc.elements.findIndex((e) => e.id === id);
  if (index === -1) return doc;
  const source = doc.elements[index];
  const copy = { ...source, id: copyId, x: source.x + 24, y: source.y + 24 };
  return withElements(doc, [
    ...doc.elements.slice(0, index + 1),
    copy,
    ...doc.elements.slice(index + 1),
  ]);
}

export type Direction = "forward" | "backward" | "front" | "back";

/** Array order is paint order: the last element is on top. */
export function reorderElement(doc: CanvasDoc, id: string, direction: Direction) {
  const from = doc.elements.findIndex((e) => e.id === id);
  if (from === -1) return doc;
  const last = doc.elements.length - 1;
  const to = {
    forward: Math.min(last, from + 1),
    backward: Math.max(0, from - 1),
    front: last,
    back: 0,
  }[direction];
  if (to === from) return doc;
  const elements = [...doc.elements];
  const [moved] = elements.splice(from, 1);
  elements.splice(to, 0, moved);
  return withElements(doc, elements);
}

export function resizeCanvas(doc: CanvasDoc, width: number, height: number): CanvasDoc {
  const clamp = (n: number) => Math.round(Math.min(4000, Math.max(200, n)));
  return { ...doc, width: clamp(width), height: clamp(height) };
}

const centered = (doc: CanvasDoc, width: number, height: number) => ({
  x: Math.round((doc.width - width) / 2),
  y: Math.round((doc.height - height) / 2),
  width,
  height,
  rotation: 0,
  opacity: 1,
});

const TEXT_PRESETS = {
  heading: { text: "Your heading", font: "display", fontSize: 88, bold: true, lineHeight: 1.1 },
  body: { text: "Add your text", font: "sans", fontSize: 36, bold: false, lineHeight: 1.4 },
  quote: {
    text: "“Whatever you can do, or dream you can, begin it.”",
    font: "serif",
    fontSize: 56,
    bold: false,
    lineHeight: 1.25,
  },
} as const;
export type TextPreset = keyof typeof TEXT_PRESETS;

export function createText(doc: CanvasDoc, preset: TextPreset, text?: string): TextElement {
  const p = TEXT_PRESETS[preset];
  const scale = Math.min(doc.width, doc.height) / 1000;
  const fontSize = Math.max(12, Math.round(p.fontSize * scale));
  const width = Math.round(doc.width * 0.5);
  return {
    ...centered(doc, width, Math.round(fontSize * p.lineHeight * (preset === "quote" ? 2 : 1))),
    ...p,
    text: text ?? p.text,
    fontSize,
    id: newId(),
    type: "text",
    italic: preset === "quote",
    align: "center",
    color: "#20211f",
  };
}

const SHAPE_RATIO: Partial<Record<ShapeKey, [number, number]>> = {
  line: [0.4, 0.006],
  tape: [0.24, 0.06],
  wave: [0.4, 0.1],
  arch: [0.24, 0.34],
};

export function createShape(doc: CanvasDoc, shape: ShapeKey, fill = "#9b8a70"): CanvasElement {
  const unit = Math.min(doc.width, doc.height);
  const [w, h] = SHAPE_RATIO[shape] ?? [0.26, 0.26];
  return {
    ...centered(doc, Math.round(unit * w), Math.max(4, Math.round(unit * h))),
    id: newId(),
    type: "shape",
    shape,
    fill,
    radius: 0,
  };
}

/** Fits an image of natural size into the canvas at a comfortable starting size. */
export function createImage(
  doc: CanvasDoc,
  source: Extract<CanvasElement, { type: "image" }>["source"],
  natural: { width: number; height: number },
): CanvasElement {
  const scale = Math.min((doc.width * 0.45) / natural.width, (doc.height * 0.45) / natural.height);
  return {
    ...centered(doc, Math.round(natural.width * scale), Math.round(natural.height * scale)),
    id: newId(),
    type: "image",
    source,
    radius: 16,
  };
}

/** Source rectangle that covers `box` without distortion (like object-fit: cover). */
export function coverCrop(
  image: { width: number; height: number },
  box: { width: number; height: number },
) {
  const scale = Math.max(box.width / image.width, box.height / image.height);
  const width = box.width / scale;
  const height = box.height / scale;
  return { x: (image.width - width) / 2, y: (image.height - height) / 2, width, height };
}

export function elementLabel(element: CanvasElement) {
  if (element.type === "text") return element.text.trim().slice(0, 40) || "Empty text";
  if (element.type === "shape") return element.shape[0].toUpperCase() + element.shape.slice(1);
  if (!element.source) return "Empty photo frame";
  return element.source.kind === "art" ? `Illustration: ${element.source.id}` : "Photo";
}
