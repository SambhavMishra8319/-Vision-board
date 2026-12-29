"use client";

import Konva from "konva";
import { useEffect, useRef, useState } from "react";
import { Group, Image as KonvaImage, Layer, Rect, Shape, Stage, Transformer } from "react-konva";
import { fontFamily, loadFonts, loadImage, useImage } from "../lib/assets";
import { GLOW_STOPS, PATTERN_COLOR, PATTERN_STEP } from "../lib/background";
import { coverCrop } from "../lib/operations";
import { type AssetUrls, assetPaths, type CanvasDoc, sourceUrl, type TextElement } from "../lib/schema";
import { ElementNode, type ElementPatch } from "./canvas-element";

/** Room around the board so handles at its edges stay reachable. */
export const STAGE_PADDING = 36;

type Props = {
  doc: CanvasDoc;
  urls: AssetUrls;
  scale: number;
  selectedId: string | null;
  touch: boolean;
  contentRef: React.RefObject<Konva.Group | null>;
  onSelect: (id: string | null) => void;
  onChange: (id: string, patch: ElementPatch & { text?: string }) => void;
  onRequestPhoto: (id: string) => void;
};

export function CanvasStage({ doc, urls, scale, selectedId, touch, contentRef, onSelect, onChange, onRequestPhoto }: Props) {
  const [ready, setReady] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const transformer = useRef<Konva.Transformer>(null);
  const editing = doc.elements.find((e): e is TextElement => e.id === editingId && e.type === "text");
  const selected = doc.elements.find((e) => e.id === selectedId);

  useEffect(() => {
    let active = true;
    void loadFonts().then(() => active && setReady(true));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const node = selectedId && !editing ? contentRef.current?.findOne((n: Konva.Node) => n.id() === selectedId) : null;
    transformer.current?.nodes(node ? [node] : []);
    transformer.current?.getLayer()?.batchDraw();
  }, [selectedId, editing, doc, ready, contentRef]);

  const width = doc.width * scale + STAGE_PADDING * 2;
  const height = doc.height * scale + STAGE_PADDING * 2;
  if (!ready) return <div style={{ width, height }} role="status" aria-label="Loading board" className="animate-pulse" />;

  return (
    <div className="relative" style={{ width, height }}>
      <Stage
        width={width}
        height={height}
        onMouseDown={(e) => (e.target === e.target.getStage() || e.target.name() === "backdrop") && onSelect(null)}
        onTap={(e) => (e.target === e.target.getStage() || e.target.name() === "backdrop") && onSelect(null)}
      >
        <Layer x={STAGE_PADDING} y={STAGE_PADDING} scaleX={scale} scaleY={scale}>
          <Group ref={contentRef} clipX={0} clipY={0} clipWidth={doc.width} clipHeight={doc.height}>
            <Background doc={doc} urls={urls} />
            {doc.elements.map((element) => (
              <ElementNode
                key={element.id}
                element={element}
                src={element.type === "image" ? sourceUrl(element.source, urls) : null}
                selected={element.id === selectedId}
                touch={touch}
                editing={element.id === editing?.id}
                onSelect={onSelect}
                onActivate={(id) => {
                  onSelect(id);
                  if (element.type === "text") setEditingId(id);
                  if (element.type === "image") onRequestPhoto(id);
                }}
                onChange={onChange}
              />
            ))}
          </Group>
        </Layer>
        <Layer>
          <Transformer
            ref={transformer}
            flipEnabled={false}
            rotationSnaps={[0, 45, 90, 135, 180, 225, 270, 315]}
            rotateAnchorOffset={24}
            anchorSize={touch ? 18 : 10}
            anchorCornerRadius={touch ? 9 : 5}
            anchorStroke="#75644a"
            borderStroke="#75644a"
            enabledAnchors={
              selected?.type === "text"
                ? ["top-left", "top-right", "bottom-left", "bottom-right", "middle-left", "middle-right"]
                : undefined
            }
            boundBoxFunc={(before, after) => (Math.abs(after.width) < 8 || Math.abs(after.height) < 4 ? before : after)}
          />
        </Layer>
      </Stage>
      {editing && (
        <TextOverlay
          key={editing.id}
          element={editing}
          scale={scale}
          onDone={(text) => {
            setEditingId(null);
            if (text !== editing.text) onChange(editing.id, { text });
          }}
        />
      )}
    </div>
  );
}

function Background({ doc, urls }: { doc: CanvasDoc; urls: AssetUrls }) {
  const { width, height, background } = doc;
  const { image } = useImage(sourceUrl(background.image, urls));
  return (
    <>
      <Rect name="backdrop" width={width} height={height} fill={background.color} preventDefault={false} />
      {image && <KonvaImage image={image} width={width} height={height} crop={coverCrop(image, doc)} listening={false} />}
      {background.pattern === "glow" && (
        <Rect
          width={width}
          height={height}
          listening={false}
          fillRadialGradientStartPoint={{ x: width / 2, y: height * 0.4 }}
          fillRadialGradientEndPoint={{ x: width / 2, y: height * 0.4 }}
          fillRadialGradientStartRadius={0}
          fillRadialGradientEndRadius={Math.hypot(width / 2, height * 0.6) * 0.6}
          fillRadialGradientColorStops={[...GLOW_STOPS]}
        />
      )}
      {["dots", "grid", "lines"].includes(background.pattern) && (
        <Shape
          listening={false}
          sceneFunc={(context) => {
            const ctx = context._context;
            ctx.fillStyle = PATTERN_COLOR;
            if (background.pattern === "dots") {
              ctx.beginPath();
              for (let x = PATTERN_STEP / 2; x < width; x += PATTERN_STEP) {
                for (let y = PATTERN_STEP / 2; y < height; y += PATTERN_STEP) {
                  ctx.moveTo(x + 3, y);
                  ctx.arc(x, y, 3, 0, Math.PI * 2);
                }
              }
              ctx.fill();
              return;
            }
            for (let y = 0; y < height; y += PATTERN_STEP) ctx.fillRect(0, y, width, 1.5);
            if (background.pattern === "grid") {
              for (let x = 0; x < width; x += PATTERN_STEP) ctx.fillRect(x, 0, 1.5, height);
            }
          }}
        />
      )}
    </>
  );
}

/** A real textarea over the canvas, so typing, IMEs and mobile keyboards just work. */
function TextOverlay({ element: e, scale, onDone }: { element: TextElement; scale: number; onDone: (text: string) => void }) {
  const [text, setText] = useState(e.text);
  const cancelled = useRef(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);
  useEffect(() => {
    const area = ref.current;
    if (!area) return;
    area.style.height = "auto";
    area.style.height = `${area.scrollHeight}px`;
  }, [text]);
  return (
    <textarea
      ref={ref}
      aria-label="Edit text"
      value={text}
      maxLength={2000}
      rows={1}
      onChange={(event) => setText(event.target.value)}
      onBlur={() => onDone(cancelled.current ? e.text : text)}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Escape") {
          cancelled.current = true;
          event.currentTarget.blur();
        } else if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
          event.currentTarget.blur();
        }
      }}
      className="outline-brand absolute resize-none overflow-hidden bg-transparent p-0 outline-2 outline-offset-2"
      style={{
        left: STAGE_PADDING + e.x * scale,
        top: STAGE_PADDING + e.y * scale,
        width: e.width * scale,
        transform: `rotate(${e.rotation}deg)`,
        transformOrigin: "0 0",
        fontFamily: fontFamily(e.font),
        fontSize: e.fontSize * scale,
        fontWeight: e.bold ? 700 : 400,
        fontStyle: e.italic ? "italic" : "normal",
        lineHeight: e.lineHeight,
        textAlign: e.align,
        color: e.color,
      }}
    />
  );
}

/** Largest canvas some mobile browsers can allocate. */
const MAX_PIXELS = 16_000_000;

/** Renders the board at full size on an offscreen stage, without editor chrome. */
export async function exportPng(content: Konva.Group, doc: CanvasDoc, urls: AssetUrls): Promise<Blob> {
  if (assetPaths(doc).some((path) => !urls[path])) throw new Error("missing asset");
  const sources = [doc.background.image, ...doc.elements.map((e) => (e.type === "image" ? e.source : null))];
  await Promise.all(sources.flatMap((s) => sourceUrl(s, urls) ?? []).map(loadImage));
  // Let React paint any image that finished loading just now.
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

  const container = document.createElement("div");
  const stage = new Konva.Stage({ container, width: doc.width, height: doc.height });
  try {
    const layer = new Konva.Layer();
    const copy = content.clone() as Konva.Group;
    copy.find(".hint").forEach((node) => node.destroy());
    layer.add(copy);
    stage.add(layer);
    layer.draw();
    const pixelRatio = Math.min(2, Math.sqrt(MAX_PIXELS / (doc.width * doc.height)));
    const blob = (await stage.toBlob({ mimeType: "image/png", pixelRatio })) as Blob | null;
    if (!blob) throw new Error("export failed");
    return blob;
  } finally {
    stage.destroy();
  }
}
