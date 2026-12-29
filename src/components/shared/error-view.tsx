"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export function ErrorView({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // Production server errors arrive redacted, with a digest that matches the server log.
    console.error(error);
  }, [error]);
  return (
    <div role="alert" className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
      <h1 className="text-2xl font-semibold">This page didn&apos;t load</h1>
      <p className="text-muted-foreground mt-2 max-w-sm text-sm">
        Your data is safe. Check your connection and try again.
      </p>
      <Button className="mt-6" onClick={() => retry()}>
        Try again
      </Button>
    </div>
  );
}
