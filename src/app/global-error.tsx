"use client";

import { ErrorView } from "@/components/shared/error-view";
import "@/styles/globals.css";

export default function GlobalError(props: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body>
        <ErrorView {...props} />
      </body>
    </html>
  );
}
