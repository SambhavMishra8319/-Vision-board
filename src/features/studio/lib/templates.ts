import { newId } from "./operations";
import type { ArtId, CanvasDoc, CanvasElement, FontKey, Pattern, ShapeKey } from "./schema";

const geometry = (x: number, y: number, width: number, height: number, o: Partial<CanvasElement>) => ({
  id: "",
  x,
  y,
  width,
  height,
  rotation: o.rotation ?? 0,
  opacity: o.opacity ?? 1,
});

type Extra = { rotation?: number; opacity?: number; radius?: number };

const art = (id: ArtId, x: number, y: number, w: number, h: number, o: Extra = {}): CanvasElement => ({
  ...geometry(x, y, w, h, o),
  type: "image",
  source: { kind: "art", id },
  radius: o.radius ?? 18,
});
const frame = (x: number, y: number, w: number, h: number, o: Extra = {}): CanvasElement => ({
  ...geometry(x, y, w, h, o),
  type: "image",
  source: null,
  radius: o.radius ?? 18,
});
const shape = (
  kind: ShapeKey,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  o: Extra = {},
): CanvasElement => ({ ...geometry(x, y, w, h, o), type: "shape", shape: kind, fill, radius: o.radius ?? 0 });
const text = (
  value: string,
  x: number,
  y: number,
  w: number,
  fontSize: number,
  o: Extra & {
    font?: FontKey;
    bold?: boolean;
    italic?: boolean;
    color?: string;
    align?: "left" | "center" | "right";
    lineHeight?: number;
  } = {},
): CanvasElement => ({
  ...geometry(x, y, w, Math.round(fontSize * (o.lineHeight ?? 1.15) * value.split("\n").length), o),
  type: "text",
  text: value,
  font: o.font ?? "sans",
  fontSize,
  bold: o.bold ?? false,
  italic: o.italic ?? false,
  align: o.align ?? "left",
  color: o.color ?? "#20211f",
  lineHeight: o.lineHeight ?? 1.15,
});

const doc = (color: string, elements: CanvasElement[], pattern: Pattern = "none"): CanvasDoc => ({
  schema: 1,
  width: 1600,
  height: 1000,
  background: { color, pattern, image: null },
  elements: elements.map((e, i) => ({ ...e, id: `t${i}` })),
});

export type Template = {
  id: string;
  name: string;
  description: string;
  category: string;
  canvas: CanvasDoc;
};

export const TEMPLATES: Template[] = [
  {
    id: "dream-life",
    name: "Dream Life",
    description: "A calm collage for the whole picture.",
    category: "lifestyle",
    canvas: doc("#f4efe6", [
      shape("arch", 60, 60, 420, 640, "#e2d3bb"),
      art("sunset", 90, 90, 360, 580, { radius: 180 }),
      art("ocean", 520, 60, 520, 330),
      frame(1080, 60, 460, 330),
      art("home", 1220, 430, 320, 510),
      frame(520, 640, 320, 300),
      art("florals", 880, 640, 300, 300),
      text("The life\nI'm creating", 540, 425, 640, 88, { font: "serif", lineHeight: 1.05 }),
      text("Slow mornings. Meaningful work. Room to breathe.", 90, 760, 360, 30, {
        color: "#75644a",
        lineHeight: 1.45,
      }),
      shape("sparkle", 1080, 440, 90, 90, "#c08552"),
    ]),
  },
  {
    id: "career-goals",
    name: "Career Goals",
    description: "Map the role, the skills and the next step.",
    category: "career",
    canvas: doc("#eceef0", [
      shape("rect", 0, 0, 560, 1000, "#24303b"),
      text("Where I'm\nheaded", 70, 90, 440, 84, { font: "display", bold: true, color: "#f4efe6", lineHeight: 1.05 }),
      shape("line", 70, 310, 120, 6, "#d9a566"),
      text("In 12 months I will be…", 70, 350, 420, 32, { color: "#c5ccd3", lineHeight: 1.4 }),
      art("city", 70, 520, 420, 410),
      art("desk", 620, 70, 500, 400),
      frame(1160, 70, 370, 400),
      text("Skills to build", 620, 530, 420, 40, { font: "display", bold: true }),
      text("•  Lead a project\n•  Speak on stage\n•  Find a mentor", 620, 600, 420, 32, { lineHeight: 1.7, color: "#46525d" }),
      shape("rect", 1090, 520, 440, 410, "#d9a566", { radius: 24 }),
      text("Make the work\nspeak first.", 1130, 620, 360, 52, { font: "serif", italic: true, lineHeight: 1.2 }),
      text("— note to self", 1130, 790, 360, 28),
    ]),
  },
  {
    id: "travel-dreams",
    name: "Travel Dreams",
    description: "Postcards from the places you'll go.",
    category: "travel",
    canvas: doc("#e8efec", [
      art("ocean", 60, 110, 470, 560, { rotation: -3, radius: 8 }),
      shape("tape", 210, 80, 170, 44, "#e6c98f", { rotation: -5, opacity: 0.9 }),
      art("road", 600, 60, 420, 420, { rotation: 2, radius: 8 }),
      art("moon", 1090, 90, 450, 400, { rotation: -2, radius: 8 }),
      frame(1130, 560, 390, 360, { rotation: 3, radius: 8 }),
      shape("tape", 1240, 530, 170, 44, "#e6c98f", { rotation: 4, opacity: 0.9 }),
      text("go see it\nfor yourself", 560, 540, 540, 120, { font: "script", bold: true, color: "#1f4b4a", align: "center", lineHeight: 0.95 }),
      text("Lisbon  ·  Kyoto  ·  Patagonia", 560, 810, 540, 32, { align: "center", color: "#47706d" }),
      shape("wave", 170, 770, 260, 70, "#5d9a94"),
      shape("sun", 80, 830, 110, 110, "#e09a55"),
    ], "dots"),
  },
  {
    id: "personal-growth",
    name: "Personal Growth",
    description: "Habits, values and who you're becoming.",
    category: "growth",
    canvas: doc("#eef0e6", [
      shape("blob", 40, 40, 620, 620, "#cfd8b8"),
      art("plant", 130, 110, 440, 480, { radius: 220 }),
      text("Becoming", 720, 90, 800, 150, { font: "serif", color: "#34432c" }),
      text("I am patient with my progress and proud of my effort.", 726, 290, 620, 36, { color: "#5a6a4d", lineHeight: 1.45 }),
      shape("rect", 720, 450, 250, 200, "#ffffff", { radius: 22 }),
      shape("rect", 1000, 450, 250, 200, "#ffffff", { radius: 22 }),
      shape("rect", 1280, 450, 250, 200, "#ffffff", { radius: 22 }),
      text("Read\n20 minutes", 720, 500, 250, 34, { align: "center", lineHeight: 1.4 }),
      text("Move\nevery day", 1000, 500, 250, 34, { align: "center", lineHeight: 1.4 }),
      text("Write\none page", 1280, 500, 250, 34, { align: "center", lineHeight: 1.4 }),
      art("journal", 720, 690, 530, 250),
      frame(1280, 690, 250, 250),
      text("growing, quietly", 110, 760, 500, 84, { font: "script", color: "#34432c", align: "center" }),
      shape("leaf", 320, 870, 60, 90, "#7d9463", { rotation: 25 }),
    ]),
  },
  {
    id: "business-vision",
    name: "Business Vision",
    description: "Mission, customers and the numbers that matter.",
    category: "business",
    canvas: doc("#f7f4ee", [
      text("The mission", 70, 70, 500, 30, { bold: true, color: "#b5562f" }),
      text("Build something\npeople would miss.", 70, 120, 970, 92, { font: "display", bold: true, lineHeight: 1.05 }),
      art("growth", 1080, 70, 450, 560),
      shape("rect", 70, 400, 460, 230, "#b5562f", { radius: 24 }),
      text("100", 110, 430, 380, 110, { font: "display", bold: true, color: "#ffffff" }),
      text("happy customers this year", 110, 555, 390, 28, { color: "#fbe6da" }),
      shape("rect", 570, 400, 470, 230, "#20211f", { radius: 24 }),
      text("Who we serve", 610, 440, 390, 30, { bold: true, color: "#e6c98f" }),
      text("Describe the one person you're building this for.", 610, 495, 390, 28, { color: "#e4e2db", lineHeight: 1.4 }),
      art("desk", 70, 680, 460, 260),
      frame(570, 680, 470, 260),
      text("Start small. Stay close to the customer. Keep going.", 1080, 690, 450, 44, { font: "serif", italic: true, lineHeight: 1.3 }),
    ], "grid"),
  },
  {
    id: "dream-home",
    name: "Dream Home",
    description: "Rooms, textures and light for your space.",
    category: "home",
    canvas: doc("#efe7dd", [
      art("home", 60, 60, 620, 620),
      frame(720, 60, 390, 390),
      art("arches", 1150, 60, 390, 620),
      art("plant", 720, 490, 390, 190),
      shape("rect", 60, 730, 130, 130, "#d8c4ab", { radius: 12 }),
      shape("rect", 210, 730, 130, 130, "#a98467", { radius: 12 }),
      shape("rect", 360, 730, 130, 130, "#6c584c", { radius: 12 }),
      shape("rect", 510, 730, 130, 130, "#adc178", { radius: 12 }),
      text("Palette & textures", 60, 885, 600, 28, { color: "#6c584c" }),
      text("A home that feels like an exhale", 720, 725, 820, 54, { font: "serif", color: "#4b3b31", lineHeight: 1.1 }),
      text("Natural light  /  open shelves  /  a reading corner", 724, 885, 800, 28, { color: "#6c584c" }),
    ]),
  },
  {
    id: "financial-goals",
    name: "Financial Goals",
    description: "Save, invest and see the milestones ahead.",
    category: "finance",
    canvas: doc("#1f3a34", [
      text("Money with\na purpose", 80, 80, 760, 112, { font: "serif", color: "#f4efe6", lineHeight: 1.02 }),
      text("Every bit saved buys future freedom.", 84, 340, 640, 34, { color: "#a9c4b8" }),
      art("growth", 960, 80, 560, 440),
      shape("rect", 80, 560, 340, 360, "#f4efe6", { radius: 26 }),
      shape("rect", 450, 560, 340, 360, "#e0b567", { radius: 26 }),
      shape("rect", 820, 560, 340, 360, "#8fb8a4", { radius: 26 }),
      text("1", 120, 590, 200, 90, { font: "serif", color: "#1f3a34" }),
      text("2", 490, 590, 200, 90, { font: "serif", color: "#1f3a34" }),
      text("3", 860, 590, 200, 90, { font: "serif", color: "#1f3a34" }),
      text("Emergency fund\nof 6 months", 120, 750, 280, 32, { lineHeight: 1.4 }),
      text("Clear all\nhigh-interest debt", 490, 750, 290, 32, { lineHeight: 1.4 }),
      text("Invest every\nsingle month", 860, 750, 280, 32, { lineHeight: 1.4 }),
      frame(1190, 560, 330, 360, { radius: 26 }),
    ]),
  },
  {
    id: "blank",
    name: "Blank Canvas",
    description: "Start with nothing but possibility.",
    category: "other",
    canvas: doc("#ffffff", []),
  },
];

export const getTemplate = (id: string) => TEMPLATES.find((t) => t.id === id);

/** A fresh copy of a template with unique element ids. */
export function instantiateTemplate(id: string): CanvasDoc | null {
  const template = getTemplate(id);
  if (!template) return null;
  const canvas = structuredClone(template.canvas);
  canvas.elements.forEach((e) => (e.id = newId()));
  return canvas;
}

export const CANVAS_PRESETS = [
  { label: "Landscape", width: 1600, height: 1000 },
  { label: "Square", width: 1200, height: 1200 },
  { label: "Portrait", width: 1080, height: 1350 },
  { label: "Desktop wallpaper", width: 1920, height: 1080 },
  { label: "Phone wallpaper", width: 1080, height: 1920 },
] as const;
