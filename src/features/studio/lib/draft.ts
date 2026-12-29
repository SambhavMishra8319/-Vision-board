import { canvasDocSchema, type CanvasDoc } from "./schema";

/**
 * Local copy of unsaved work, so a crash or lost connection never loses edits.
 * Kept only while something is unsaved, and removed on logout.
 */
const PREFIX = "vision-board:draft:";
const keyFor = (boardId: string) => `${PREFIX}${boardId}`;

export function writeDraft(boardId: string, version: number, doc: CanvasDoc) {
  try {
    localStorage.setItem(keyFor(boardId), JSON.stringify({ version, doc }));
  } catch (error) {
    console.warn("Could not keep a local draft", error);
  }
}

export function readDraft(boardId: string): { version: number; doc: CanvasDoc } | null {
  try {
    const raw = localStorage.getItem(keyFor(boardId));
    if (!raw) return null;
    const { version, doc } = JSON.parse(raw);
    const parsed = canvasDocSchema.safeParse(doc);
    return parsed.success && typeof version === "number" ? { version, doc: parsed.data } : null;
  } catch {
    return null;
  }
}

export function clearDraft(boardId: string) {
  try {
    localStorage.removeItem(keyFor(boardId));
  } catch {
    // Storage is blocked, so there is no draft to remove.
  }
}

export function clearAllDrafts() {
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(PREFIX)) localStorage.removeItem(key);
    }
  } catch {
    // Storage is blocked, so there are no drafts to remove.
  }
}
