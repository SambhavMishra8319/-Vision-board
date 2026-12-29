import "server-only";
import { PAGE_SIZE } from "@/lib/constants";
import { DbError, unwrap } from "@/lib/errors";
import { pageCount, pageRange } from "@/lib/pages";
import { likePattern } from "@/lib/search-params";
import type { Db } from "@/lib/supabase/server";
import { type AssetUrls, assetPaths, type CanvasDoc, canvasDocSchema } from "@/features/studio/lib/schema";
import type { BoardRow, Option } from "@/types";

export type Board = Omit<BoardRow, "canvas" | "user_id"> & { canvas: CanvasDoc };

const COLUMNS = "id, title, category, canvas, version, created_at, updated_at";

export function parseBoard(row: Omit<BoardRow, "user_id">): Board {
  return { ...row, canvas: canvasDocSchema.parse(row.canvas) };
}

export async function listBoards(
  supabase: Db,
  options: { q?: string; category?: string; sort?: string; page?: number; pageSize?: number } = {},
) {
  const size = options.pageSize ?? PAGE_SIZE;
  const [column, ascending] =
    options.sort === "title"
      ? (["title", true] as const)
      : options.sort === "created"
        ? (["created_at", false] as const)
        : (["updated_at", false] as const);
  let query = supabase.from("vision_boards").select(COLUMNS, { count: "exact" });
  if (options.q) query = query.ilike("title", likePattern(options.q));
  if (options.category) query = query.eq("category", options.category);
  const { data, error, count } = await query
    .order(column, { ascending })
    .order("id")
    .range(...pageRange(options.page ?? 1, size));
  // PGRST103: page past the end, e.g. after deleting the last board on it.
  if (error && error.code !== "PGRST103") throw new DbError(error);
  const boards = (data ?? []).map(parseBoard);
  return {
    boards,
    count: count ?? 0,
    pageCount: pageCount(count, size),
    urls: await signAssets(supabase, boards.map((b) => b.canvas)),
  };
}

export async function getBoard(supabase: Db, id: string): Promise<Board | null> {
  const { data, error } = await supabase.from("vision_boards").select(COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new DbError(error);
  return data && parseBoard(data);
}

export async function boardOptions(supabase: Db): Promise<Option[]> {
  return unwrap(await supabase.from("vision_boards").select("id, title").order("updated_at", { ascending: false }).limit(200));
}

/** Short-lived URLs for private images. Storage RLS limits these to the owner. */
export async function signAssets(supabase: Db, docs: CanvasDoc[]): Promise<AssetUrls> {
  const paths = [...new Set(docs.flatMap(assetPaths))];
  if (paths.length === 0) return {};
  const { data, error } = await supabase.storage.from("board-assets").createSignedUrls(paths, 60 * 60 * 6);
  if (error) {
    console.error("[storage] sign", error.message);
    return {};
  }
  return Object.fromEntries(data.flatMap((d) => (d.path && d.signedUrl ? [[d.path, d.signedUrl]] : [])));
}
