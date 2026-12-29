import { ConflictError, PermanentSaveError } from "./autosave";
import type { CanvasDoc } from "./schema";

const PERMANENT = [401, 403, 404, 413, 422];

export async function saveCanvas(boardId: string, canvas: CanvasDoc, version: number): Promise<{ version: number }> {
  let response: Response;
  try {
    response = await fetch(`/api/boards/${boardId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ version, canvas }),
    });
  } catch {
    throw new Error("You seem to be offline. Your changes are kept on this device.");
  }
  const body = await response.json().catch(() => null);
  if (response.ok && typeof body?.version === "number") return { version: body.version };
  if (response.status === 409 && typeof body?.version === "number") throw new ConflictError(body.version);
  const message = body?.error ?? "Could not save right now.";
  throw PERMANENT.includes(response.status) ? new PermanentSaveError(message) : new Error(message);
}
