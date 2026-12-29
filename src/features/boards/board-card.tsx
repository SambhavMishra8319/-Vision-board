"use client";

import { Copy, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FormDialog } from "@/components/shared/dialog-form";
import { FormField } from "@/components/shared/form-field";
import { OptionSelect } from "@/components/shared/option-select";
import { RowMenu } from "@/components/shared/row-menu";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { BoardPreview } from "@/features/studio/components/board-preview";
import type { AssetUrls } from "@/features/studio/lib/schema";
import { useAction } from "@/hooks/use-action";
import { CATEGORIES, categoryLabel } from "@/lib/constants";
import { formatDate } from "@/lib/dates";
import { deleteBoard, duplicateBoard, updateBoard } from "./actions";
import type { Board } from "./queries";

export function BoardCard({ board, urls }: { board: Board; urls: AssetUrls }) {
  const { pending, run } = useAction();
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const close = () => setDialog(null);
  return (
    <article aria-busy={pending} className="group aria-busy:opacity-60">
      <Link href={`/boards/${board.id}`} aria-label={`Open ${board.title}`} className="block rounded-2xl">
        <div className="bg-muted grid aspect-[8/5] place-items-center overflow-hidden rounded-2xl border transition-shadow group-hover:shadow-lg">
          <BoardPreview
            doc={board.canvas}
            urls={urls}
            label={`Preview of ${board.title}`}
            className={board.canvas.width / board.canvas.height < 1.6 ? "h-full w-auto" : undefined}
          />
        </div>
      </Link>
      <div className="mt-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold">
            <Link href={`/boards/${board.id}`}>{board.title}</Link>
          </h2>
          <p className="text-muted-foreground mt-0.5 text-xs">
            {categoryLabel(board.category)}, edited {formatDate(board.updated_at.slice(0, 10))}
          </p>
          <p className="text-muted-foreground text-xs">Created {formatDate(board.created_at.slice(0, 10))}</p>
        </div>
        <RowMenu label={`Options for ${board.title}`}>
          <DropdownMenuItem onSelect={() => setDialog("edit")}>
            <Pencil /> Rename
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void run(() => duplicateBoard({ id: board.id }), { success: "Board duplicated." })}>
            <Copy /> Duplicate
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setDialog("delete")}>
            <Trash2 /> Delete
          </DropdownMenuItem>
        </RowMenu>
      </div>
      <FormDialog title="Rename board" open={dialog === "edit"} onOpenChange={close}>
        {() => <BoardDetailsForm board={board} onDone={close} />}
      </FormDialog>
      <ConfirmDialog
        open={dialog === "delete"}
        onOpenChange={close}
        title={`Delete “${board.title}”?`}
        description="The board and its uploaded photos will be permanently removed. Linked goals are kept."
        onConfirm={() => run(() => deleteBoard({ id: board.id }), { success: "Board deleted." })}
      />
    </article>
  );
}

export function BoardDetailsForm({
  board,
  onDone,
}: {
  board: { id: string; title: string; category: string };
  onDone: (values: { title: string; category: string }) => void;
}) {
  const { pending, run } = useAction();
  const [title, setTitle] = useState(board.title);
  const [category, setCategory] = useState(board.category);
  return (
    <form
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        void run(() => updateBoard({ id: board.id, title, category }), {
          success: "Board updated.",
          onSuccess: () => onDone({ title: title.trim(), category }),
        });
      }}
    >
      <FormField label="Board name">
        {(p) => <Input {...p} required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />}
      </FormField>
      <FormField label="Category">
        {(p) => (
          <OptionSelect
            {...p}
            value={category}
            onChange={setCategory}
            options={CATEGORIES.map((c) => ({ value: c.id, label: c.label }))}
          />
        )}
      </FormField>
      <Button type="submit" disabled={pending} className="justify-self-end">
        {pending ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}
