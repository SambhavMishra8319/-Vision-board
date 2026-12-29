"use client";

import { useTheme } from "next-themes";
import { useEffect, useRef } from "react";

/** Applies the saved theme once when signing in on a new device. */
export function ThemeSync({ theme }: { theme: string }) {
  const { setTheme } = useTheme();
  const applied = useRef(false);
  useEffect(() => {
    if (applied.current) return;
    applied.current = true;
    if (localStorage.getItem("theme") === null) setTheme(theme);
  }, [theme, setTheme]);
  return null;
}
