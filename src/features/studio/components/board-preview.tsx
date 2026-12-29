import { cn } from "cn";
import Image from "next/image";
import { type AssetUrls, type CanvasDoc, type CanvasElement, type FontKey, sourceUrl } from "../lib/schema";
import { SHAPE_PATHS } from "../lib/shapes";
import { patternCss } from "../lib/background";

const FONT_VAR: Record<FontKey, string> = {
  sans: "var(--font-inter)",
  display: "var(--font-manrope)",
  serif: "var(--font-fraunces)",
  script: "var(--font-caveat)",
};

/**
 * Renders a canvas document as plain HTML, scaled with container units. Used for
 * covers and template previews so they are always in sync with the saved board.
 */
export function BoardPreview({
  doc,
  urls = {},
  className,
  label,
}: {
  doc: CanvasDoc;
  urls?: AssetUrls;
  className?: string;
  label?: string;
}) {
  const unit = (n: number) => `${((n / doc.width) * 100).toFixed(3)}cqw`;
  const background = sourceUrl(doc.background.image, urls);
  return (
    <div
      role="img"
      aria-label={label ?? "Vision board preview"}
      className={cn("@container relative w-full overflow-hidden select-none", className)}
      style={{ aspectRatio: `${doc.width} / ${doc.height}`, backgroundColor: doc.background.color }}
    >
      {background && <CoverImage src={background} />}
      <div className="absolute inset-0" style={patternCss(doc.background.pattern, unit)} />
      {doc.elements.map((e) => (
        <div
          key={e.id}
          className="absolute"
          style={{
            left: unit(e.x),
            top: unit(e.y),
            width: unit(e.width),
            height: e.type === "text" ? undefined : unit(e.height),
            opacity: e.opacity,
            transform: e.rotation ? `rotate(${e.rotation}deg)` : undefined,
            transformOrigin: "0 0",
          }}
        >
          <PreviewElement element={e} urls={urls} unit={unit} />
        </div>
      ))}
    </div>
  );
}

function CoverImage({ src }: { src: string }) {
  // unoptimized: signed, user-private URLs must not be cached by a shared optimizer.
  return <Image src={src} alt="" fill unoptimized className="object-cover" />;
}

function PreviewElement({
  element: e,
  urls,
  unit,
}: {
  element: CanvasElement;
  urls: AssetUrls;
  unit: (n: number) => string;
}) {
  if (e.type === "text") {
    return (
      <div
        className="break-words whitespace-pre-wrap"
        style={{
          fontFamily: FONT_VAR[e.font],
          fontSize: unit(e.fontSize),
          fontWeight: e.bold ? 700 : 400,
          fontStyle: e.italic ? "italic" : undefined,
          lineHeight: e.lineHeight,
          textAlign: e.align,
          color: e.color,
        }}
      >
        {e.text}
      </div>
    );
  }
  if (e.type === "image") {
    const src = sourceUrl(e.source, urls);
    return (
      <div className="relative size-full overflow-hidden bg-black/8" style={{ borderRadius: unit(Math.min(e.radius, e.width / 2, e.height / 2)) }}>
        {src && <CoverImage src={src} />}
      </div>
    );
  }
  if (e.shape === "rect" || e.shape === "circle") {
    return (
      <div
        className="size-full"
        style={{ backgroundColor: e.fill, borderRadius: e.shape === "circle" ? "50%" : unit(Math.min(e.radius, e.width / 2, e.height / 2)) }}
      />
    );
  }
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="size-full" aria-hidden="true">
      <path d={SHAPE_PATHS[e.shape]} fill={e.fill} />
    </svg>
  );
}
