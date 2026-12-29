"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/types";

/** Runs a server action with a pending flag and consistent success/error toasts. */
export function useAction() {
  const [pending, startTransition] = useTransition();
  const run = <T>(
    action: () => Promise<ActionResult<T>>,
    options: { success?: string; onSuccess?: (data: T) => void; onError?: () => void } = {},
  ) =>
    new Promise<boolean>((resolve) => {
      startTransition(async () => {
        let result: ActionResult<T>;
        try {
          result = await action();
        } catch {
          result = { ok: false, error: "Can't reach the server. Check your connection and try again." };
        }
        if (result.ok) {
          if (options.success) toast.success(options.success);
          options.onSuccess?.(result.data);
        } else {
          toast.error(result.error);
          options.onError?.();
        }
        resolve(result.ok);
      });
    });
  return { pending, run };
}
