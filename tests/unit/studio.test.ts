import { describe, expect, it } from "vitest";
import { commit, createHistory, redo, undo } from "@/features/studio/lib/history";
import {
  addElement,
  coverCrop,
  createImage,
  createShape,
  createText,
  duplicateElement,
  removeElement,
  reorderElement,
  resizeCanvas,
  updateElement,
} from "@/features/studio/lib/operations";
import { assetPaths, type CanvasDoc, canvasDocSchema, remapAssets } from "@/features/studio/lib/schema";
import { getTemplate, instantiateTemplate, TEMPLATES } from "@/features/studio/lib/templates";

const blank = () => instantiateTemplate("blank")!;
function withThree(): CanvasDoc {
  let doc = blank();
  for (const id of ["a", "b", "c"]) doc = addElement(doc, { ...createShape(doc, "rect"), id });
  return doc;
}
const ids = (doc: CanvasDoc) => doc.elements.map((e) => e.id).join("");

describe("canvas operations", () => {
  it("adds, updates and removes elements without mutating the original", () => {
    const doc = withThree();
    const moved = updateElement(doc, "b", { x: 10, opacity: 0.5 });
    expect(moved.elements[1]).toMatchObject({ id: "b", x: 10, opacity: 0.5 });
    expect(doc.elements[1].x).not.toBe(10);
    expect(ids(removeElement(moved, "b"))).toBe("ac");
  });

  it("never lets a patch change identity or type", () => {
    const doc = updateElement(withThree(), "a", { id: "z", type: "text" });
    expect(doc.elements[0]).toMatchObject({ id: "a", type: "shape" });
  });

  it("duplicates directly above the source with an offset", () => {
    const doc = withThree();
    const next = duplicateElement(doc, "a", "x");
    expect(ids(next)).toBe("axbc");
    expect(next.elements[1].x).toBe(doc.elements[0].x + 24);
  });

  it.each([
    ["forward", "a", "bac"],
    ["backward", "c", "acb"],
    ["front", "a", "bca"],
    ["back", "c", "cab"],
    ["forward", "c", "abc"],
    ["backward", "a", "abc"],
  ] as const)("moves %s %s to %s", (direction, id, expected) => {
    expect(ids(reorderElement(withThree(), id, direction))).toBe(expected);
  });

  it("clamps the canvas size", () => {
    expect(resizeCanvas(blank(), 5, 99999)).toMatchObject({ width: 200, height: 4000 });
  });

  it("crops to cover without distortion", () => {
    expect(coverCrop({ width: 400, height: 200 }, { width: 100, height: 100 })).toEqual({ x: 100, y: 0, width: 200, height: 200 });
  });

  it("creates elements that pass validation", () => {
    let doc = blank();
    doc = addElement(doc, createText(doc, "quote"));
    doc = addElement(doc, createShape(doc, "line"));
    doc = addElement(doc, createImage(doc, null, { width: 3000, height: 2000 }));
    expect(canvasDocSchema.safeParse(doc).success).toBe(true);
  });
});

describe("history", () => {
  it("undoes, redoes and drops the redo stack on a new change", () => {
    let h = createHistory(1);
    h = commit(h, 2);
    h = commit(h, 3);
    h = undo(h);
    expect(h.present).toBe(2);
    expect(redo(h).present).toBe(3);
    h = commit(h, 9);
    expect(h.future).toEqual([]);
    expect(undo(undo(undo(h))).present).toBe(1);
  });

  it("collapses a rapid gesture into one step, but not separate ones", () => {
    let h = createHistory(0);
    h = commit(h, 1, "opacity", 1000);
    h = commit(h, 2, "opacity", 1200);
    expect(undo(h).present).toBe(0);
    h = commit(h, 3, "opacity", 5000);
    expect(undo(h).present).toBe(2);
    h = commit(h, 4, "color", 5100);
    expect(undo(h).present).toBe(3);
  });
});

describe("canvas documents", () => {
  it("survives a JSON round trip unchanged", () => {
    const doc = instantiateTemplate("travel-dreams")!;
    expect(canvasDocSchema.parse(JSON.parse(JSON.stringify(doc)))).toEqual(doc);
  });

  it("rejects unsafe or broken documents", () => {
    const doc = withThree();
    expect(canvasDocSchema.safeParse({ ...doc, width: 1e9 }).success).toBe(false);
    expect(canvasDocSchema.safeParse(updateElement(doc, "a", { fill: "url(evil)" })).success).toBe(false);
    expect(canvasDocSchema.safeParse(updateElement(doc, "a", { x: NaN })).success).toBe(false);
  });

  it("lists and remaps uploaded assets", () => {
    let doc = blank();
    doc = addElement(doc, { ...createImage(doc, { kind: "asset", path: "u/b/1.webp" }, { width: 10, height: 10 }), id: "i" });
    doc.background.image = { kind: "asset", path: "u/b/2.webp" };
    expect(assetPaths(doc).sort()).toEqual(["u/b/1.webp", "u/b/2.webp"]);
    const copy = remapAssets(doc, { "u/b/1.webp": "u/c/1.webp", "u/b/2.webp": "u/c/2.webp" });
    expect(assetPaths(copy).sort()).toEqual(["u/c/1.webp", "u/c/2.webp"]);
  });

  it("offers eight valid templates and gives each copy fresh ids", () => {
    expect(TEMPLATES).toHaveLength(8);
    for (const t of TEMPLATES) expect(canvasDocSchema.safeParse(t.canvas).success, t.name).toBe(true);
    const [a, b] = [instantiateTemplate("dream-life")!, instantiateTemplate("dream-life")!];
    expect(a.elements[0].id).not.toBe(b.elements[0].id);
    expect(getTemplate("dream-life")!.canvas.elements[0].id).toBe("t0");
    expect(instantiateTemplate("nope")).toBeNull();
  });
});
