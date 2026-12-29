"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

/**
 * Dialog whose body mounts on open, so forms always start from current values.
 * Uncontrolled with a trigger, or controlled with open/onOpenChange.
 */
export function FormDialog({
  trigger,
  title,
  description,
  open: controlled,
  onOpenChange,
  className,
  children,
}: {
  trigger?: React.ReactNode;
  title: string;
  description?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  children: (close: () => void) => React.ReactNode;
}) {
  const [internal, setInternal] = useState(false);
  const setOpen = onOpenChange ?? setInternal;
  const open = controlled ?? internal;
  // A new key per opening: reopening during the exit animation would otherwise
  // bring back the closing dialog, with its old field values.
  const [session, setSession] = useState({ open, id: 0 });
  if (session.open !== open) setSession({ open, id: session.id + (open ? 1 : 0) });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent key={session.id} className={className} {...(description ? {} : { "aria-describedby": undefined })}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children(() => setOpen(false))}
      </DialogContent>
    </Dialog>
  );
}
