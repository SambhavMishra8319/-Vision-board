"use client";

import type Konva from "konva";
import { memo } from "react";
import { Ellipse, Group, Image as KonvaImage, Path, Rect, Text } from "react-konva";
import { fontFamily, useImage } from "../lib/assets";
import { coverCrop } from "../lib/operations";
import type { CanvasElement } from "../lib/schema";
import { SHAPE_PATHS } from "../lib/shapes";

export type ElementPatch = Partial<Record<"x" | "y" | "width" | "height" | "rotation" | "fontSize", number>>;

type Props = {
  element: CanvasElement;
  src: string | null;
  selected: boolean;
  /** On touch screens an element must be selected before it can be dragged, so scrolling still works. */
  touch: boolean;
  editing: boolean;
  onSelect: (id: string) => void;
  onActivate: (id: string) => void;
  onChange: (id: string, patch: ElementPatch) => void;
};

const MIN = 8;

export const ElementNode = memo(function ElementNode(props: Props) {
  const { element: e, selected, touch, onSelect, onActivate, onChange } = props;

  const commit = (node: Konva.Node, patch: ElementPatch) => {
    node.scale({ x: 1, y: 1 });
    onChange(e.id, { x: node.x(), y: node.y(), rotation: node.rotation(), ...patch });
  };
  const common = {
    id: e.id,
    x: e.x,
    y: e.y,
    rotation: e.rotation,
    opacity: props.editing ? 0 : e.opacity,
    draggable: !touch || selected,
    preventDefault: !touch || selected,
    onMouseDown: () => onSelect(e.id),
    onTap: () => onSelect(e.id),
    onDblClick: () => onActivate(e.id),
    onDblTap: () => onActivate(e.id),
    onDragEnd: (event: Konva.KonvaEventObject<DragEvent>) => onChange(e.id, { x: event.target.x(), y: event.target.y() }),
  };

  if (e.type === "image") return <ImageNode {...props} element={e} common={common} commit={commit} />;

  if (e.type === "text") {
    return (
      <Text
        {...common}
        text={e.text || " "}
        width={e.width}
        fontFamily={fontFamily(e.font)}
        fontSize={e.fontSize}
        fontStyle={`${e.italic ? "italic " : ""}${e.bold ? "bold" : "normal"}`}
        align={e.align}
        fill={e.color}
        lineHeight={e.lineHeight}
        onTransform={({ target }) => {
          // Side handles re-wrap the text; corner handles scale the lettering.
          if (Math.abs(target.scaleX() - target.scaleY()) > 0.0001) {
            target.setAttrs({ width: Math.max(e.fontSize, target.width() * target.scaleX()), scaleX: 1, scaleY: 1 });
          }
        }}
        onTransformEnd={({ target }) => {
          const scale = target.scaleX();
          const fontSize = Math.min(600, Math.max(6, e.fontSize * scale));
          commit(target, { fontSize, width: Math.max(MIN, target.width() * scale), height: Math.max(MIN, target.height() * scale) });
        }}
      />
    );
  }

  const resize = ({ target }: Konva.KonvaEventObject<Event>) =>
    commit(target, {
      width: Math.max(MIN, target.width() * target.scaleX()),
      height: Math.max(MIN / 2, target.height() * target.scaleY()),
    });

  if (e.shape === "rect") {
    return (
      <Rect
        {...common}
        width={e.width}
        height={e.height}
        fill={e.fill}
        cornerRadius={Math.min(e.radius, e.width / 2, e.height / 2)}
        onTransformEnd={resize}
      />
    );
  }
  if (e.shape === "circle") {
    // Offset moves the ellipse's origin to its top-left corner like every other element.
    return (
      <Ellipse
        {...common}
        radiusX={e.width / 2}
        radiusY={e.height / 2}
        offsetX={-e.width / 2}
        offsetY={-e.height / 2}
        fill={e.fill}
        onTransformEnd={resize}
      />
    );
  }
  return (
    <Path
      {...common}
      data={SHAPE_PATHS[e.shape]}
      fill={e.fill}
      scaleX={e.width / 100}
      scaleY={e.height / 100}
      onTransformEnd={({ target }) =>
        // Paths live in a 100x100 box, so the node's scale is the size.
        onChange(e.id, {
          x: target.x(),
          y: target.y(),
          rotation: target.rotation(),
          width: Math.max(MIN, target.scaleX() * 100),
          height: Math.max(MIN / 2, target.scaleY() * 100),
        })
      }
    />
  );
});

function ImageNode({
  element: e,
  src,
  common,
  commit,
}: Props & {
  element: Extract<CanvasElement, { type: "image" }>;
  common: object;
  commit: (node: Konva.Node, patch: ElementPatch) => void;
}) {
  const { image, failed } = useImage(src);
  const radius = Math.min(e.radius, e.width / 2, e.height / 2);
  const hint = failed ? "Photo couldn't load" : e.source ? "" : "Double-click to add a photo";

  /** Re-crops while resizing, so photos never look stretched. */
  function liveResize({ target }: Konva.KonvaEventObject<Event>) {
    const group = target as unknown as Konva.Group;
    const body = group.findOne<Konva.Rect>(".body");
    if (!body) return;
    const width = Math.max(MIN, body.width() * group.scaleX());
    const height = Math.max(MIN, body.height() * group.scaleY());
    group.scale({ x: 1, y: 1 });
    body.setAttrs({ width, height, ...(image && { crop: coverCrop(image, { width, height }) }) });
    group.findOne(".hint")?.setAttrs({ width, height });
  }

  return (
    <Group
      {...common}
      onTransform={liveResize}
      onTransformEnd={(event) => {
        const body = (event.target as unknown as Konva.Group).findOne(".body");
        if (body) commit(event.target, { width: body.width(), height: body.height() });
      }}
    >
      {image ? (
        <KonvaImage name="body" image={image} width={e.width} height={e.height} crop={coverCrop(image, e)} cornerRadius={radius} />
      ) : (
        <Rect name="body" width={e.width} height={e.height} fill="rgba(32,33,31,0.08)" cornerRadius={radius} />
      )}
      {!image && hint && (
        <Text
          name="hint"
          text={hint}
          width={e.width}
          height={e.height}
          align="center"
          verticalAlign="middle"
          padding={12}
          fontFamily={fontFamily("sans")}
          fontSize={Math.max(12, Math.min(26, e.width / 14))}
          fill="rgba(32,33,31,0.6)"
          listening={false}
        />
      )}
    </Group>
  );
}
