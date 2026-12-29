"use client";

import { cn } from "cn";
import {
  ArrowLeft,
  Check,
  CloudAlert,
  CloudUpload,
  Copy,
  Download,
  Layers,
  LoaderCircle,
  Maximize,
  Minus,
  MoreHorizontal,
  Pencil,
  Plus,
  Redo2,
  Save,
  SlidersHorizontal,
  Trash2,
  Undo2,
  Wallpaper,
} from "lucide-react";
import type Konva from "konva";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FormDialog } from "@/components/shared/dialog-form";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { deleteBoard, duplicateBoard } from "@/features/boards/actions";
import { BoardDetailsForm } from "@/features/boards/board-card";
import type { Board } from "@/features/boards/queries";
import { useAction } from "@/hooks/use-action";
import { useMediaQuery } from "@/hooks/use-media-query";
import { IMAGE_ACCEPT, ImageError } from "@/lib/image";
import { type StudioState, useStudio } from "../hooks/use-studio";
import { clearDraft } from "../lib/draft";
import { createImage } from "../lib/operations";
import type { AssetUrls, ImageSource } from "../lib/schema";
import { uploadBoardImage } from "../lib/upload";
import { CanvasStage, exportPng, STAGE_PADDING } from "./canvas-stage";
import { AddPanel, CanvasPanel, EditPanel, LayersPanel, type PhotoTarget } from "./panels";

type PanelKey = "add" | "canvas" | "layers" | "edit";
const PANELS: { key: PanelKey; label: string; icon: typeof Plus }[] = [
  { key: "add", label: "Add", icon: Plus },
  { key: "canvas", label: "Canvas", icon: Wallpaper },
  { key: "layers", label: "Layers", icon: Layers },
  { key: "edit", label: "Edit", icon: SlidersHorizontal },
];

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 3;

export default function Studio({ board, urls: initialUrls, userId }: { board: Board; urls: AssetUrls; userId: string }) {
  const router = useRouter();
  const studio = useStudio(board);
  const { doc, selected, select, update, add, change } = studio;
  const [details, setDetails] = useState({ title: board.title, category: board.category });
  const [urls, setUrls] = useState(initialUrls);
  const [uploading, setUploading] = useState(false);
  const [panel, setPanel] = useState<PanelKey | null>(null);
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null);
  const { pending, run } = useAction();
  const desktop = useMediaQuery("(min-width: 1024px)");
  const touch = useMediaQuery("(pointer: coarse)");
  const content = useRef<Konva.Group>(null);
  const canvasArea = useRef<HTMLElement>(null);
  const viewport = useViewport(canvasArea, doc.width, doc.height);

  /* ---- photos ---- */
  const fileInput = useRef<HTMLInputElement>(null);
  const photoTarget = useRef<PhotoTarget>({ kind: "new" });
  const pickPhoto = useCallback((target: PhotoTarget) => {
    photoTarget.current = target;
    fileInput.current?.click();
  }, []);

  async function addPhoto(file: File, target: PhotoTarget) {
    setUploading(true);
    try {
      const asset = await uploadBoardImage(userId, board.id, file);
      setUrls((u) => ({ ...u, [asset.path]: asset.url }));
      const source: ImageSource = { kind: "asset", path: asset.path };
      if (target.kind === "background") change((d) => ({ ...d, background: { ...d.background, image: source } }));
      else if (target.kind === "replace") update(target.id, { source });
      else add(createImage(doc, source, asset));
    } catch (error) {
      if (!(error instanceof ImageError)) console.error("Photo upload failed", error);
      toast.error(error instanceof ImageError ? error.message : "That photo couldn't be added. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  /* ---- keyboard ---- */
  const { undo, redo, save, remove, duplicate } = studio;
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select, [contenteditable], [role=dialog], [role=alertdialog], [role=menu], [role=slider]")) return;
      const key = event.key.toLowerCase();
      if (event.ctrlKey || event.metaKey) {
        if (key === "z") {
          if (event.shiftKey) redo();
          else undo();
        } else if (key === "y") redo();
        else if (key === "s") void save();
        else if (key === "d" && selected) duplicate(selected.id);
        else return;
        event.preventDefault();
        return;
      }
      if (!selected) return;
      const step = event.shiftKey ? 10 : 1;
      const nudge = { arrowleft: [-step, 0], arrowright: [step, 0], arrowup: [0, -step], arrowdown: [0, step] }[key];
      if (nudge) update(selected.id, { x: selected.x + nudge[0], y: selected.y + nudge[1] }, "nudge");
      else if (key === "delete" || key === "backspace") remove(selected.id);
      else if (key === "escape") select(null);
      else return;
      event.preventDefault();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selected, select, update, remove, duplicate, undo, redo, save]);

  /* ---- board actions ---- */
  async function leave() {
    if (!(await save())) toast.warning("We couldn't save just now. Your changes are kept on this device.");
    router.push("/boards");
  }

  async function download() {
    if (!content.current) return;
    try {
      const blob = await exportPng(content.current, doc, urls);
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `${details.title.replace(/[^\p{L}\p{N} _-]/gu, "").trim() || "vision-board"}.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
    } catch (error) {
      console.error("Export failed", error);
      toast.error("The image couldn't be exported because a photo didn't load. Reload the page and try again.");
    }
  }

  const panelProps = { studio, uploading, onPickPhoto: pickPhoto };
  const panels: Record<PanelKey, React.ReactNode> = {
    add: <AddPanel {...panelProps} />,
    canvas: <CanvasPanel {...panelProps} />,
    layers: <LayersPanel studio={studio} />,
    edit: <EditPanel {...panelProps} />,
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="bg-card flex h-14 shrink-0 items-center gap-1 border-b px-2 sm:gap-2 sm:px-4">
        <Button variant="ghost" size="icon" aria-label="Back to boards" onClick={() => void leave()}>
          <ArrowLeft />
        </Button>
        <h1 className="min-w-0 text-base">
          <button type="button" className="hover:bg-accent block max-w-full truncate rounded-md px-2 py-1 font-semibold" title="Rename board" onClick={() => setDialog("rename")}>
            {details.title}
          </button>
        </h1>
        <SaveIndicator studio={studio} />
        <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
          <Button variant="ghost" size="icon" aria-label="Undo" disabled={!studio.canUndo} onClick={undo}>
            <Undo2 />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Redo" disabled={!studio.canRedo} onClick={redo}>
            <Redo2 />
          </Button>
          <Button className="hidden sm:inline-flex" onClick={() => void download()}>
            <Download /> Export PNG
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Board options" disabled={pending}>
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => void save()}>
                <Save /> Save now
              </DropdownMenuItem>
              <DropdownMenuItem className="sm:hidden" onSelect={() => void download()}>
                <Download /> Export PNG
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setDialog("rename")}>
                <Pencil /> Rename
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={async () => {
                  if (!(await save())) return void toast.error("Save this board before duplicating it.");
                  void run(() => duplicateBoard({ id: board.id }), {
                    success: "You're now editing the copy.",
                    onSuccess: ({ id }) => router.push(`/boards/${id}`),
                  });
                }}
              >
                <Copy /> Duplicate board
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => setDialog("delete")}>
                <Trash2 /> Delete board
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <Notices studio={studio} />

      <div className="flex min-h-0 flex-1">
        {desktop && (
          <aside aria-label="Board tools" className="bg-card w-72 shrink-0 overflow-y-auto border-r p-4">
            <Tabs defaultValue="add" className="gap-5">
              <TabsList className="w-full">
                {PANELS.slice(0, 3).map((p) => (
                  <TabsTrigger key={p.key} value={p.key} className="flex-1">
                    {p.label}
                  </TabsTrigger>
                ))}
              </TabsList>
              {PANELS.slice(0, 3).map((p) => (
                <TabsContent key={p.key} value={p.key}>
                  {panels[p.key]}
                </TabsContent>
              ))}
            </Tabs>
          </aside>
        )}

        <div className="relative min-w-0 flex-1">
          <main
            ref={canvasArea}
            aria-label="Board canvas"
            className="bg-secondary absolute inset-0 grid overflow-auto [place-items:safe_center]"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const file = e.dataTransfer.files[0];
              if (file) void addPhoto(file, { kind: "new" });
            }}
          >
            {viewport.scale > 0 && (
              <CanvasStage
                doc={doc}
                urls={urls}
                scale={viewport.scale}
                selectedId={selected?.id ?? null}
                touch={touch}
                contentRef={content}
                onSelect={select}
                onChange={update}
                onRequestPhoto={(id) => pickPhoto({ kind: "replace", id })}
              />
            )}
          </main>
          <div role="group" aria-label="Zoom" className="bg-card absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center rounded-xl border p-1 shadow-md">
            <Button variant="ghost" size="icon-sm" aria-label="Zoom out" disabled={viewport.scale <= MIN_ZOOM} onClick={() => viewport.zoomBy(1 / 1.25)}>
              <Minus />
            </Button>
            <span className="w-12 text-center text-xs tabular-nums" aria-live="polite">
              {Math.round(viewport.scale * 100)}%
            </span>
            <Button variant="ghost" size="icon-sm" aria-label="Zoom in" disabled={viewport.scale >= MAX_ZOOM} onClick={() => viewport.zoomBy(1.25)}>
              <Plus />
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label="Fit board to screen" onClick={viewport.fit}>
              <Maximize />
            </Button>
          </div>
        </div>

        {desktop && (
          <aside aria-label="Selected element" className="bg-card w-72 shrink-0 overflow-y-auto border-l p-4">
            {panels.edit}
          </aside>
        )}
      </div>

      {!desktop && (
        <>
          {panel && (
            <section aria-label={PANELS.find((p) => p.key === panel)?.label} className="bg-card max-h-[38dvh] shrink-0 overflow-y-auto border-t p-4">
              {panels[panel]}
            </section>
          )}
          <nav aria-label="Board tools" className="bg-card grid shrink-0 grid-cols-4 border-t pb-[env(safe-area-inset-bottom)]">
            {PANELS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                aria-expanded={panel === key}
                onClick={() => setPanel(panel === key ? null : key)}
                className={cn("flex flex-col items-center gap-1 py-2.5 text-xs", panel === key ? "font-medium" : "text-muted-foreground")}
              >
                <Icon className="size-5" aria-hidden="true" />
                {label}
              </button>
            ))}
          </nav>
        </>
      )}

      <input
        ref={fileInput}
        type="file"
        accept={IMAGE_ACCEPT}
        aria-label="Choose a photo"
        tabIndex={-1}
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void addPhoto(file, photoTarget.current);
        }}
      />
      <FormDialog title="Rename board" open={dialog === "rename"} onOpenChange={() => setDialog(null)}>
        {(close) => (
          <BoardDetailsForm
            board={{ id: board.id, ...details }}
            onDone={(values) => {
              setDetails(values);
              close();
            }}
          />
        )}
      </FormDialog>
      <ConfirmDialog
        open={dialog === "delete"}
        onOpenChange={() => setDialog(null)}
        title={`Delete “${details.title}”?`}
        description="The board and its uploaded photos will be permanently removed. Linked goals are kept."
        onConfirm={async () => {
          await save();
          return run(() => deleteBoard({ id: board.id }), {
            success: "Board deleted.",
            onSuccess: () => {
              clearDraft(board.id);
              router.push("/boards");
            },
          });
        }}
      />
    </div>
  );
}

function SaveIndicator({ studio }: { studio: StudioState }) {
  const { status, message } = studio.saveState;
  const view = {
    saved: { icon: Check, text: "Saved" },
    unsaved: { icon: CloudUpload, text: "Unsaved" },
    saving: { icon: LoaderCircle, text: "Saving…" },
    error: { icon: CloudAlert, text: "Not saved" },
    conflict: { icon: CloudAlert, text: "Not saved" },
  }[status];
  return (
    <span
      role="status"
      data-testid="save-status"
      title={message}
      className={cn("flex shrink-0 items-center gap-1.5 text-xs", status === "error" || status === "conflict" ? "text-destructive" : "text-muted-foreground")}
    >
      <view.icon className={cn("size-3.5", status === "saving" && "animate-spin")} aria-hidden="true" />
      <span className="sr-only sm:not-sr-only">{view.text}</span>
    </span>
  );
}

/** Recovery prompts: a leftover draft, a failed save, or an edit made elsewhere. */
function Notices({ studio }: { studio: StudioState }) {
  const { status, message } = studio.saveState;
  const notice =
    status === "conflict"
      ? {
          text: "This board was changed in another tab or device.",
          actions: [
            { label: "Keep my version", run: () => void studio.overwrite() },
            { label: "Load the other version", run: () => window.location.reload() },
          ],
        }
      : status === "error"
        ? { text: message ?? "Could not save.", actions: [{ label: "Try again", run: () => void studio.save() }] }
        : studio.hasDraft
          ? {
              text: "You have edits from last time that weren't saved.",
              actions: [
                { label: "Restore them", run: studio.restoreDraft },
                { label: "Discard", run: studio.discardDraft },
              ],
            }
          : null;
  if (!notice) return null;
  return (
    <div role="alert" className="bg-brand-soft flex shrink-0 flex-wrap items-center justify-center gap-x-4 gap-y-2 border-b px-4 py-2 text-sm">
      {notice.text}
      <span className="flex gap-2">
        {notice.actions.map((a, i) => (
          <Button key={a.label} size="xs" variant={i === 0 ? "default" : "outline"} onClick={a.run}>
            {a.label}
          </Button>
        ))}
      </span>
    </div>
  );
}

/** Fits the board to the available space until the user picks a zoom level. */
function useViewport(ref: React.RefObject<HTMLElement | null>, width: number, height: number) {
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState<number | null>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setBox({ width: element.offsetWidth, height: element.offsetHeight }));
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  const available = { width: box.width - STAGE_PADDING * 2, height: box.height - STAGE_PADDING * 2 };
  const fitScale = Math.min(available.width / width, available.height / height, 1.5);
  const scale = box.width === 0 ? 0 : (zoom ?? Math.max(MIN_ZOOM, fitScale));
  return {
    scale,
    fit: () => setZoom(null),
    zoomBy: (factor: number) => setZoom(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, scale * factor))),
  };
}
