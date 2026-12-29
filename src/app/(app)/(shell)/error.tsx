"use client";

import { ErrorView } from "@/components/shared/error-view";

export default function ShellError(props: { error: unknown; retry: () => void }) {
  return <ErrorView {...props} />;
}
