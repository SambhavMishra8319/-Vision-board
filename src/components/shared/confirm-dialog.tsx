"use client";

import { useState, useTransition } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Props = {
  title: string;
  description: string;
  confirmLabel?: string;
  /** Requires typing this word before the action is enabled. */
  typeToConfirm?: string;
  /** Return false to keep the dialog open, e.g. after an error. */
  onConfirm: () => Promise<boolean | void>;
} & (
  | { trigger: React.ReactNode; open?: undefined; onOpenChange?: undefined }
  | { trigger?: undefined; open: boolean; onOpenChange: (open: boolean) => void }
);

export function ConfirmDialog({
  title,
  description,
  confirmLabel = "Delete",
  typeToConfirm,
  onConfirm,
  trigger,
  open: controlledOpen,
  onOpenChange,
}: Props) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [pending, startTransition] = useTransition();
  const open = controlledOpen ?? internalOpen;
  const setOpen = (next: boolean) => {
    if (pending) return;
    setTyped("");
    (onOpenChange ?? setInternalOpen)(next);
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      {trigger && <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {typeToConfirm && (
          <div className="grid gap-2">
            <Label htmlFor="confirm-word">Type {typeToConfirm} to confirm</Label>
            <Input
              id="confirm-word"
              autoComplete="off"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
            />
          </div>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={pending || (typeToConfirm !== undefined && typed !== typeToConfirm)}
            onClick={() =>
              startTransition(async () => {
                if ((await onConfirm()) !== false) {
                  setTyped("");
                  (onOpenChange ?? setInternalOpen)(false);
                }
              })
            }
          >
            {pending ? "Working…" : confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
