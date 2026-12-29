"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import type { Board } from "@/features/boards/queries";
import { Autosaver, type SaveState } from "../lib/autosave";
import { clearDraft, readDraft, writeDraft } from "../lib/draft";
import { commit, createHistory, type History, redo, undo } from "../lib/history";
import { addElement, type Direction, duplicateElement, newId, removeElement, reorderElement, updateElement } from "../lib/operations";
import { saveCanvas } from "../lib/save";
import type { CanvasDoc, CanvasElement } from "../lib/schema";

type Change = (doc: CanvasDoc) => CanvasDoc;
type HistoryAction = { type: "commit"; change: Change; key: string | null; at: number } | { type: "undo" } | { type: "redo" };

function reducer(history: History<CanvasDoc>, action: HistoryAction): History<CanvasDoc> {
  if (action.type === "undo") return undo(history);
  if (action.type === "redo") return redo(history);
  return commit(history, action.change(history.present), action.key, action.at);
}

/** Editor state: document history, selection, autosave and draft recovery. */
export function useStudio(board: Board) {
  const boardId = board.id;
  const [history, dispatch] = useReducer(reducer, board.canvas, createHistory<CanvasDoc>);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>({ status: "saved" });
  const [draft, setDraft] = useState(() => {
    const stored = readDraft(boardId);
    return stored && JSON.stringify(stored.doc) !== JSON.stringify(board.canvas) ? stored.doc : null;
  });
  const [autosaver] = useState(
    () =>
      new Autosaver<CanvasDoc>({
        version: board.version,
        save: (doc, version) => saveCanvas(boardId, doc, version),
        onState: (state) => {
          if (state.status === "saved") clearDraft(boardId);
          setSaveState(state);
        },
      }),
  );

  const doc = history.present;
  const selected = doc.elements.find((e) => e.id === selectedId) ?? null;

  const seen = useRef(doc);
  useEffect(() => {
    if (seen.current === doc) return;
    seen.current = doc;
    writeDraft(boardId, autosaver.currentVersion, doc);
    autosaver.schedule(doc);
  }, [doc, boardId, autosaver]);

  useEffect(() => {
    const guard = (event: BeforeUnloadEvent) => {
      if (autosaver.hasUnsaved) event.preventDefault();
    };
    const flushWhenHidden = () => {
      if (document.visibilityState === "hidden") void autosaver.flush();
    };
    const flushOnline = () => void autosaver.flush();
    window.addEventListener("beforeunload", guard);
    window.addEventListener("online", flushOnline);
    document.addEventListener("visibilitychange", flushWhenHidden);
    return () => {
      window.removeEventListener("beforeunload", guard);
      window.removeEventListener("online", flushOnline);
      document.removeEventListener("visibilitychange", flushWhenHidden);
      void autosaver.flush();
    };
  }, [autosaver]);

  const change = useCallback((fn: Change, key: string | null = null) => {
    dispatch({ type: "commit", change: fn, key, at: Date.now() });
  }, []);

  const add = useCallback(
    (element: CanvasElement) => {
      change((d) => addElement(d, element));
      setSelectedId(element.id);
    },
    [change],
  );
  const update = useCallback(
    (id: string, patch: Parameters<typeof updateElement>[2], key?: string) =>
      change((d) => updateElement(d, id, patch), key ? `${id}:${key}` : null),
    [change],
  );
  const remove = useCallback(
    (id: string) => {
      change((d) => removeElement(d, id));
      setSelectedId(null);
    },
    [change],
  );
  const duplicate = useCallback(
    (id: string) => {
      const copyId = newId();
      change((d) => duplicateElement(d, id, copyId));
      setSelectedId(copyId);
    },
    [change],
  );
  const reorder = useCallback((id: string, direction: Direction) => change((d) => reorderElement(d, id, direction)), [change]);

  return {
    doc,
    selected,
    select: setSelectedId,
    change,
    add,
    update,
    remove,
    duplicate,
    reorder,
    undo: useCallback(() => dispatch({ type: "undo" }), []),
    redo: useCallback(() => dispatch({ type: "redo" }), []),
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    saveState,
    save: useCallback(() => autosaver.flush(), [autosaver]),
    overwrite: useCallback(() => autosaver.overwrite(), [autosaver]),
    hasDraft: draft !== null,
    restoreDraft: () => {
      if (draft) change(() => draft);
      setDraft(null);
    },
    discardDraft: () => {
      setDraft(null);
      if (!autosaver.hasUnsaved) clearDraft(boardId);
    },
  };
}
export type StudioState = ReturnType<typeof useStudio>;
