"use server";

import { refresh } from "next/cache";
import { runAction } from "@/lib/action";
import { unwrap, UserError } from "@/lib/errors";
import type { Db } from "@/lib/supabase/server";
import { idSchema } from "@/lib/validation";
import { resizeCanvas } from "@/features/studio/lib/operations";
import { assetPaths, canvasDocSchema, remapAssets } from "@/features/studio/lib/schema";
import { instantiateTemplate } from "@/features/studio/lib/templates";
import { createBoardSchema, registerAssetSchema, updateBoardSchema } from "./schema";

const BUCKET = "board-assets";

export async function createBoard(input: unknown) {
  return runAction(createBoardSchema, input, async ({ supabase }, { title, category, templateId, size }) => {
    let canvas = instantiateTemplate(templateId);
    if (!canvas) throw new UserError("That template doesn't exist.");
    if (size && templateId === "blank") canvas = resizeCanvas(canvas, size.width, size.height);
    return unwrap(await supabase.from("vision_boards").insert({ title, category, canvas }).select("id").single());
  });
}

export async function updateBoard(input: unknown) {
  return runAction(updateBoardSchema, input, async ({ supabase }, { id, ...values }) => {
    unwrap(await supabase.from("vision_boards").update(values).eq("id", id).select("id").single());
    refresh();
  });
}

export async function duplicateBoard(input: unknown) {
  return runAction(idSchema, input, async ({ supabase, userId }, { id }) => {
    const source = unwrap(
      await supabase.from("vision_boards").select("title, category, canvas").eq("id", id).single(),
    );
    const canvas = canvasDocSchema.parse(source.canvas);
    const paths = assetPaths(canvas);
    const copyId = crypto.randomUUID();
    const mapping = Object.fromEntries(
      paths.map((path) => [path, `${userId}/${copyId}/${path.split("/").pop()}`]),
    );
    const title = `${source.title.slice(0, 113)} (copy)`;
    unwrap(
      await supabase
        .from("vision_boards")
        .insert({ id: copyId, title, category: source.category, canvas: remapAssets(canvas, mapping) })
        .select("id")
        .single(),
    );
    try {
      await copyAssets(supabase, copyId, mapping);
    } catch (error) {
      await removeBoard(supabase, userId, copyId);
      throw error;
    }
    refresh();
    return { id: copyId };
  });
}

/** Each board owns its files, so deleting one never breaks its copy. */
async function copyAssets(supabase: Db, boardId: string, mapping: Record<string, string>) {
  const paths = Object.keys(mapping);
  if (paths.length === 0) return;
  const rows = unwrap(
    await supabase
      .from("board_assets")
      .select("storage_path, mime_type, size_bytes, width, height")
      .in("storage_path", paths),
  );
  const results = await Promise.all(paths.map((p) => supabase.storage.from(BUCKET).copy(p, mapping[p])));
  const failed = results.find((r) => r.error);
  if (failed?.error) throw new Error(`Copying board images failed: ${failed.error.message}`);
  if (rows.length === 0) return;
  unwrap(
    await supabase
      .from("board_assets")
      .insert(rows.map((r) => ({ ...r, board_id: boardId, storage_path: mapping[r.storage_path] })))
      .select("id"),
  );
}

export async function deleteBoard(input: unknown) {
  return runAction(idSchema, input, async ({ supabase, userId }, { id }) => {
    await removeBoard(supabase, userId, id);
    refresh();
  });
}

/** Row first: a leftover file is harmless, a board with missing images is not. */
async function removeBoard(supabase: Db, userId: string, id: string) {
  unwrap(await supabase.from("vision_boards").delete().eq("id", id).select("id").single());
  const folder = `${userId}/${id}`;
  const files = await supabase.storage.from(BUCKET).list(folder, { limit: 1000 });
  const paths = (files.data ?? []).map((f) => `${folder}/${f.name}`);
  const removed = paths.length ? await supabase.storage.from(BUCKET).remove(paths) : null;
  const error = files.error ?? removed?.error;
  if (error) console.error("[storage] cleanup", error.message);
}

/** Records an upload made directly to storage and returns a URL to show it. */
export async function registerAsset(input: unknown) {
  return runAction(registerAssetSchema, input, async ({ supabase }, asset) => {
    const { error } = await supabase
      .from("board_assets")
      .insert({
        board_id: asset.boardId,
        storage_path: asset.path,
        mime_type: asset.mimeType,
        size_bytes: asset.size,
        width: asset.width,
        height: asset.height,
      });
    const signed = error
      ? null
      : await supabase.storage.from(BUCKET).createSignedUrl(asset.path, 60 * 60 * 6);
    if (error || !signed?.data) {
      await supabase.storage.from(BUCKET).remove([asset.path]);
      throw new UserError("That image couldn't be added. Please try again.");
    }
    return { path: asset.path, url: signed.data.signedUrl };
  });
}
