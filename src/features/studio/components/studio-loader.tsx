"use client";

import dynamic from "next/dynamic";
import { LoaderCircle } from "lucide-react";

/** Konva needs the DOM and is heavy, so it loads only here and only in the browser. */
export const StudioLoader = dynamic(() => import("./studio"), {
  ssr: false,
  loading: () => (
    <div role="status" className="text-muted-foreground flex h-dvh items-center justify-center gap-3 text-sm">
      <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> Opening your board…
    </div>
  ),
});
