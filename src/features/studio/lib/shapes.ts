import type { ShapeKey } from "./schema";

/**
 * Path data in a 100x100 box, shared by the Konva editor and the HTML preview.
 * rect and circle are drawn natively so corners stay round at any size.
 */
export const SHAPE_PATHS: Record<Exclude<ShapeKey, "rect" | "circle">, string> = {
  triangle: "M50 4 L98 96 L2 96 Z",
  line: "M0 0 H100 V100 H0 Z",
  star: "M50 2 L61.8 35.8 L97.6 36.5 L69 58.2 L79.4 92.5 L50 72 L20.6 92.5 L31 58.2 L2.4 36.5 L38.2 35.8 Z",
  heart:
    "M50 92 C20 68 4 52 4 31 C4 16 15 7 27 7 C37 7 46 13 50 23 C54 13 63 7 73 7 C85 7 96 16 96 31 C96 52 80 68 50 92 Z",
  arch: "M0 100 V50 C0 22 22 0 50 0 C78 0 100 22 100 50 V100 Z",
  sparkle: "M50 0 C54 34 66 46 100 50 C66 54 54 66 50 100 C46 66 34 54 0 50 C34 46 46 34 50 0 Z",
  blob: "M72 9 C90 20 100 42 95 63 C90 85 68 99 46 97 C24 95 5 80 3 58 C1 37 14 24 29 13 C43 3 57 0 72 9 Z",
  leaf: "M50 0 C86 22 92 64 50 100 C8 64 14 22 50 0 Z",
  sun: "M50 22 a28 28 0 1 0 .01 0 Z M47 0 h6 v14 h-6 Z M47 86 h6 v14 h-6 Z M0 47 h14 v6 h-14 Z M86 47 h14 v6 h-14 Z M12.5 16.7 l4.2 -4.2 l9.9 9.9 l-4.2 4.2 Z M73.4 77.6 l4.2 -4.2 l9.9 9.9 l-4.2 4.2 Z M12.5 83.3 l9.9 -9.9 l4.2 4.2 l-9.9 9.9 Z M73.4 22.4 l9.9 -9.9 l4.2 4.2 l-9.9 9.9 Z",
  wave: "M0 40 C12 5 25 5 37 40 C46 68 54 68 63 40 C75 5 88 5 100 40 V62 C88 27 75 27 63 62 C54 90 46 90 37 62 C25 27 12 27 0 62 Z",
  tape: "M0 0 L3 10 L0 20 L3 30 L0 40 L3 50 L0 60 L3 70 L0 80 L3 90 L0 100 H100 L97 90 L100 80 L97 70 L100 60 L97 50 L100 40 L97 30 L100 20 L97 10 L100 0 Z",
};

export const BASIC_SHAPES: ShapeKey[] = ["rect", "circle", "triangle", "star", "heart", "line"];
export const DECORATIONS: ShapeKey[] = ["arch", "sparkle", "blob", "leaf", "sun", "wave", "tape"];
