import { useEffect, useState } from "react";
import type { FontKey } from "./schema";

const cache = new Map<string, Promise<HTMLImageElement>>();

/** Loads an image CORS-clean, so the canvas can still be exported. */
export function loadImage(src: string): Promise<HTMLImageElement> {
  const cached = cache.get(src);
  if (cached) return cached;
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new window.Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => {
      cache.delete(src);
      reject(new Error("Image failed to load"));
    };
    image.src = src;
  });
  cache.set(src, promise);
  return promise;
}

export function useImage(src: string | null) {
  const [state, setState] = useState<{ src: string; image: HTMLImageElement | null } | null>(null);
  useEffect(() => {
    if (!src) return;
    let active = true;
    loadImage(src).then(
      (image) => active && setState({ src, image }),
      () => active && setState({ src, image: null }),
    );
    return () => {
      active = false;
    };
  }, [src]);
  const current = state?.src === src ? state : null;
  return { image: current?.image ?? null, failed: current !== null && current.image === null };
}

const FONT_VARIABLES: Record<FontKey, string> = {
  sans: "--font-inter",
  display: "--font-manrope",
  serif: "--font-fraunces",
  script: "--font-caveat",
};

export const FONT_LABELS: Record<FontKey, string> = {
  sans: "Clean",
  display: "Modern",
  serif: "Editorial",
  script: "Handwritten",
};

/** next/font generates family names, so read them from the CSS variables. */
export const fontFamily = (key: FontKey) =>
  getComputedStyle(document.documentElement).getPropertyValue(FONT_VARIABLES[key]).trim() || "sans-serif";

let fontsPromise: Promise<unknown> | null = null;

/** Canvas text is measured once, so fonts must be ready before drawing. */
export function loadFonts() {
  fontsPromise ??= Promise.race([
    Promise.allSettled(
      (Object.keys(FONT_VARIABLES) as FontKey[]).flatMap((key) =>
        ["400", "700", ...(key === "serif" ? ["italic 400"] : [])].map((style) =>
          document.fonts.load(`${style} 20px ${fontFamily(key)}`),
        ),
      ),
    ),
    new Promise((resolve) => setTimeout(resolve, 4000)),
  ]);
  return fontsPromise;
}
