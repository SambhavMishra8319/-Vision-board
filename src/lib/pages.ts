import "server-only";
import { unwrap } from "./errors";

const BATCH = 1000;

/** Reads every row of a query. PostgREST caps a single response at 1000 rows. */
export async function fetchAll<T>(
  query: (from: number, to: number) => PromiseLike<{
    data: T[] | null;
    error: { message: string; code?: string } | null;
  }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += BATCH) {
    const batch = unwrap(await query(from, from + BATCH - 1));
    rows.push(...batch);
    if (batch.length < BATCH) return rows;
  }
}

export const pageRange = (page: number, size: number): [number, number] => [(page - 1) * size, page * size - 1];
export const pageCount = (count: number | null, size: number) => Math.max(1, Math.ceil((count ?? 0) / size));
