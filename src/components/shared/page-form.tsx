"use client";

import { useSyncExternalStore } from "react";

const noSubscription = () => () => {};

/**
 * A form that is part of the server-rendered page. Its fields stay disabled
 * until React takes over: text typed earlier would be replaced by the default
 * values, and an early submit would be a native one. `method="post"` makes sure
 * such a submit could never put a password in the URL.
 */
export function PageForm({ children, ...props }: Omit<React.ComponentProps<"form">, "method">) {
  const hydrated = useSyncExternalStore(noSubscription, () => true, () => false);
  return (
    <form noValidate className="grid gap-5" {...props} method="post">
      <fieldset disabled={!hydrated} className="contents">
        {children}
      </fieldset>
    </form>
  );
}
