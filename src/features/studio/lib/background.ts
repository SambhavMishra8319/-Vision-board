import type { CSSProperties } from "react";
import type { Pattern } from "./schema";

/** Pattern spacing in canvas units, shared with the Konva background. */
export const PATTERN_STEP = 40;
export const PATTERN_COLOR = "rgba(32,33,31,0.12)";
export const GLOW_STOPS = [0, "rgba(255,255,255,0.65)", 1, "rgba(255,255,255,0)"] as const;

export const PATTERN_LABELS: Record<Pattern, string> = {
  none: "Plain",
  dots: "Dots",
  grid: "Grid",
  lines: "Lines",
  glow: "Soft glow",
};

export function patternCss(pattern: Pattern, unit: (n: number) => string): CSSProperties {
  const step = unit(PATTERN_STEP);
  const line = unit(1.5);
  const horizontal = `linear-gradient(to bottom, ${PATTERN_COLOR} ${line}, transparent ${line})`;
  const vertical = `linear-gradient(to right, ${PATTERN_COLOR} ${line}, transparent ${line})`;
  switch (pattern) {
    case "dots":
      return {
        backgroundImage: `radial-gradient(circle, ${PATTERN_COLOR} ${unit(3)}, transparent ${unit(3.5)})`,
        backgroundSize: `${step} ${step}`,
      };
    case "grid":
      return { backgroundImage: `${horizontal}, ${vertical}`, backgroundSize: `${step} ${step}` };
    case "lines":
      return { backgroundImage: horizontal, backgroundSize: `100% ${step}` };
    case "glow":
      return {
        backgroundImage: "radial-gradient(circle at 50% 40%, rgba(255,255,255,0.65), rgba(255,255,255,0) 60%)",
      };
    default:
      return {};
  }
}
