"use client";

import { cn } from "cn";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronDown,
  ChevronsDown,
  ChevronsUp,
  ChevronUp,
  Copy,
  Heading,
  ImagePlus,
  Image as ImageIcon,
  Italic,
  RectangleHorizontal,
  Shapes,
  Trash2,
  Type,
} from "lucide-react";
import Image from "next/image";
import { OptionSelect } from "@/components/shared/option-select";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { StudioState } from "../hooks/use-studio";
import { FONT_LABELS } from "../lib/assets";
import { PATTERN_LABELS } from "../lib/background";
import { createImage, createShape, createText, elementLabel, resizeCanvas } from "../lib/operations";
import { QUOTES } from "../lib/quotes";
import { ART_IDS, artUrl, type CanvasElement, FONT_KEYS, type FontKey, PATTERNS, type ShapeKey } from "../lib/schema";
import { BASIC_SHAPES, DECORATIONS, SHAPE_PATHS } from "../lib/shapes";
import { CANVAS_PRESETS } from "../lib/templates";
import { ColorField, NumberField, PanelSection, SliderField } from "./fields";

/** What a chosen photo should be used for. */
export type PhotoTarget = { kind: "new" } | { kind: "replace"; id: string } | { kind: "background" };
type PanelProps = { studio: StudioState; uploading: boolean; onPickPhoto: (target: PhotoTarget) => void };

export function AddPanel({ studio, uploading, onPickPhoto }: PanelProps) {
  const { doc, add } = studio;
  return (
    <div className="grid gap-7">
      <PanelSection title="Photos">
        <Button variant="outline" disabled={uploading} onClick={() => onPickPhoto({ kind: "new" })}>
          <ImagePlus /> {uploading ? "Uploading…" : "Upload photo"}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => add(createImage(doc, null, { width: 400, height: 300 }))}>
          <RectangleHorizontal /> Add empty frame
        </Button>
      </PanelSection>
      <PanelSection title="Text">
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => add(createText(doc, "heading"))}>
            <Heading /> Heading
          </Button>
          <Button variant="outline" onClick={() => add(createText(doc, "body"))}>
            <Type /> Text
          </Button>
        </div>
      </PanelSection>
      <PanelSection title="Quotes">
        <ul className="grid gap-1.5">
          {QUOTES.map((quote) => (
            <li key={quote}>
              <button
                type="button"
                onClick={() => add(createText(doc, "quote", quote))}
                className="hover:bg-accent w-full rounded-lg border px-3 py-2 text-left font-serif text-sm italic"
              >
                {quote}
              </button>
            </li>
          ))}
        </ul>
      </PanelSection>
      <PanelSection title="Shapes">
        <ShapeGrid shapes={BASIC_SHAPES} onAdd={(s) => add(createShape(doc, s))} />
      </PanelSection>
      <PanelSection title="Decorations">
        <ShapeGrid shapes={DECORATIONS} onAdd={(s) => add(createShape(doc, s, "#c9735a"))} />
      </PanelSection>
      <PanelSection title="Illustrations">
        <div className="grid grid-cols-3 gap-2">
          {ART_IDS.map((id) => (
            <button
              key={id}
              type="button"
              aria-label={`Add ${id} illustration`}
              onClick={() => add(createImage(doc, { kind: "art", id }, { width: 800, height: 800 }))}
              className="relative aspect-square overflow-hidden rounded-lg border transition-transform hover:scale-[1.03]"
            >
              <Image src={artUrl(id)} alt="" fill unoptimized className="object-cover" />
            </button>
          ))}
        </div>
      </PanelSection>
    </div>
  );
}

function ShapeGrid({ shapes, onAdd }: { shapes: ShapeKey[]; onAdd: (shape: ShapeKey) => void }) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {shapes.map((shape) => (
        <button
          key={shape}
          type="button"
          aria-label={`Add ${shape}`}
          onClick={() => onAdd(shape)}
          className="hover:bg-accent text-brand grid aspect-square place-items-center rounded-lg border"
        >
          <svg viewBox="0 0 100 100" className={cn("size-7", ["line", "tape", "wave"].includes(shape) && "h-3")} preserveAspectRatio="none" aria-hidden="true">
            {shape === "rect" ? (
              <rect width="100" height="100" rx="8" fill="currentColor" />
            ) : shape === "circle" ? (
              <circle cx="50" cy="50" r="50" fill="currentColor" />
            ) : (
              <path d={SHAPE_PATHS[shape]} fill="currentColor" />
            )}
          </svg>
        </button>
      ))}
    </div>
  );
}

export function CanvasPanel({ studio, uploading, onPickPhoto }: PanelProps) {
  const { doc, change } = studio;
  const { background } = doc;
  const setBackground = (patch: Partial<typeof background>, key?: string) =>
    change((d) => ({ ...d, background: { ...d.background, ...patch } }), key ?? null);
  const preset = CANVAS_PRESETS.findIndex((p) => p.width === doc.width && p.height === doc.height);
  return (
    <div className="grid gap-7">
      <PanelSection title="Background">
        <ColorField label="Background color" value={background.color} onChange={(color) => setBackground({ color }, "bg-color")} />
        <div className="grid gap-2">
          <Label id="pattern-label">Pattern</Label>
          <div role="group" aria-labelledby="pattern-label" className="flex flex-wrap gap-1.5">
            {PATTERNS.map((p) => (
              <Button key={p} size="sm" variant={background.pattern === p ? "default" : "outline"} aria-pressed={background.pattern === p} onClick={() => setBackground({ pattern: p })}>
                {PATTERN_LABELS[p]}
              </Button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" disabled={uploading} onClick={() => onPickPhoto({ kind: "background" })}>
            <ImagePlus /> {background.image ? "Replace background photo" : "Background photo"}
          </Button>
          {background.image && (
            <Button variant="ghost" size="sm" onClick={() => setBackground({ image: null })}>
              Remove
            </Button>
          )}
        </div>
      </PanelSection>
      <PanelSection title="Size">
        <OptionSelect
          aria-label="Canvas size"
          value={preset === -1 ? "custom" : String(preset)}
          onChange={(v) => {
            const size = CANVAS_PRESETS[Number(v)];
            if (size) change((d) => resizeCanvas(d, size.width, size.height));
          }}
          options={[
            ...CANVAS_PRESETS.map((p, i) => ({ value: String(i), label: p.label })),
            ...(preset === -1 ? [{ value: "custom", label: "Custom" }] : []),
          ]}
        />
        <div className="grid grid-cols-2 gap-3">
          <NumberField label="Width" value={doc.width} min={200} max={4000} onCommit={(w) => change((d) => resizeCanvas(d, w, d.height))} />
          <NumberField label="Height" value={doc.height} min={200} max={4000} onCommit={(h) => change((d) => resizeCanvas(d, d.width, h))} />
        </div>
      </PanelSection>
    </div>
  );
}

const TYPE_ICONS = { text: Type, image: ImageIcon, shape: Shapes };

/** Also the keyboard route to elements, since canvas pixels can't take focus. */
export function LayersPanel({ studio }: { studio: StudioState }) {
  const { doc, selected, select } = studio;
  if (doc.elements.length === 0) {
    return <p className="text-muted-foreground text-sm">Nothing on the board yet. Add a photo or some text to begin.</p>;
  }
  return (
    <ul className="grid gap-1" aria-label="Layers, top first">
      {doc.elements.toReversed().map((e) => {
        const Icon = TYPE_ICONS[e.type];
        return (
          <li key={e.id}>
            <button
              type="button"
              aria-pressed={selected?.id === e.id}
              onClick={() => select(e.id)}
              className="hover:bg-accent aria-pressed:bg-secondary flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm"
            >
              <Icon className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{elementLabel(e)}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function EditPanel({ studio, uploading, onPickPhoto }: PanelProps) {
  const e = studio.selected;
  if (!e) return <p className="text-muted-foreground text-sm">Select something on the board to edit it.</p>;
  const set = (patch: Parameters<StudioState["update"]>[1], key?: string) => studio.update(e.id, patch, key);
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap gap-1">
        {(
          [
            ["front", "Bring to front", ChevronsUp],
            ["forward", "Bring forward", ChevronUp],
            ["backward", "Send backward", ChevronDown],
            ["back", "Send to back", ChevronsDown],
          ] as const
        ).map(([direction, label, Icon]) => (
          <Button key={direction} variant="outline" size="icon-sm" aria-label={label} title={label} onClick={() => studio.reorder(e.id, direction)}>
            <Icon />
          </Button>
        ))}
        <span className="flex-1" />
        <Button variant="outline" size="icon-sm" aria-label="Duplicate element" title="Duplicate" onClick={() => studio.duplicate(e.id)}>
          <Copy />
        </Button>
        <Button variant="outline" size="icon-sm" aria-label="Delete element" title="Delete" onClick={() => studio.remove(e.id)}>
          <Trash2 />
        </Button>
      </div>
      {e.type === "text" && <TextFields element={e} set={set} />}
      {e.type === "image" && (
        <PanelSection title="Photo">
          <Button variant="outline" disabled={uploading} onClick={() => onPickPhoto({ kind: "replace", id: e.id })}>
            <ImagePlus /> {uploading ? "Uploading…" : e.source ? "Replace photo" : "Add photo"}
          </Button>
        </PanelSection>
      )}
      {e.type === "shape" && <ColorField label="Fill" value={e.fill} onChange={(fill) => set({ fill }, "fill")} />}
      {(e.type === "image" || (e.type === "shape" && e.shape === "rect")) && (
        <SliderField
          label="Rounded corners"
          value={Math.min(e.radius, Math.min(e.width, e.height) / 2)}
          min={0}
          max={Math.max(1, Math.round(Math.min(e.width, e.height) / 2))}
          onChange={(radius) => set({ radius }, "radius")}
        />
      )}
      <SliderField label="Opacity" value={e.opacity * 100} min={0} max={100} suffix="%" onChange={(v) => set({ opacity: v / 100 }, "opacity")} />
      <PanelSection title="Position">
        <div className="grid grid-cols-2 gap-3">
          <NumberField label="X" value={e.x} min={-20000} max={20000} onCommit={(x) => set({ x })} />
          <NumberField label="Y" value={e.y} min={-20000} max={20000} onCommit={(y) => set({ y })} />
          <NumberField label="Width" value={e.width} min={8} max={20000} onCommit={(width) => set({ width })} />
          {e.type !== "text" && <NumberField label="Height" value={e.height} min={4} max={20000} onCommit={(height) => set({ height })} />}
          <NumberField label="Rotation" value={e.rotation} min={-360} max={360} onCommit={(rotation) => set({ rotation })} />
        </div>
      </PanelSection>
    </div>
  );
}

function TextFields({
  element: e,
  set,
}: {
  element: Extract<CanvasElement, { type: "text" }>;
  set: (patch: Parameters<StudioState["update"]>[1], key?: string) => void;
}) {
  const aligns = [
    ["left", AlignLeft],
    ["center", AlignCenter],
    ["right", AlignRight],
  ] as const;
  return (
    <>
      <div className="grid gap-2">
        <Label htmlFor="element-text">Text</Label>
        <Textarea id="element-text" rows={3} maxLength={2000} value={e.text} onChange={(ev) => set({ text: ev.target.value }, "text")} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="element-font">Font</Label>
        <OptionSelect id="element-font" value={e.font} onChange={(font) => set({ font: font as FontKey })} options={FONT_KEYS.map((k) => ({ value: k, label: FONT_LABELS[k] }))} />
      </div>
      <div className="flex flex-wrap gap-1">
        <Button variant={e.bold ? "default" : "outline"} size="icon-sm" aria-label="Bold" aria-pressed={e.bold} onClick={() => set({ bold: !e.bold })}>
          <Bold />
        </Button>
        <Button variant={e.italic ? "default" : "outline"} size="icon-sm" aria-label="Italic" aria-pressed={e.italic} onClick={() => set({ italic: !e.italic })}>
          <Italic />
        </Button>
        <span className="w-2" />
        {aligns.map(([align, Icon]) => (
          <Button key={align} variant={e.align === align ? "default" : "outline"} size="icon-sm" aria-label={`Align ${align}`} aria-pressed={e.align === align} onClick={() => set({ align })}>
            <Icon />
          </Button>
        ))}
      </div>
      <SliderField label="Font size" value={e.fontSize} min={8} max={300} onChange={(fontSize) => set({ fontSize }, "fontSize")} />
      <SliderField label="Line spacing" value={e.lineHeight * 100} min={70} max={250} step={5} suffix="%" onChange={(v) => set({ lineHeight: v / 100 }, "lineHeight")} />
      <ColorField label="Text color" value={e.color} onChange={(color) => set({ color }, "color")} />
    </>
  );
}

