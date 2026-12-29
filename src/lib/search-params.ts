export type SearchParams = Record<string, string | string[] | undefined>;

export function param(params: SearchParams, key: string): string {
  const value = params[key];
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

/** Returns the param only when it is one of the allowed values. */
export function enumParam<T extends string>(params: SearchParams, key: string, allowed: readonly T[]) {
  const value = param(params, key);
  return (allowed as readonly string[]).includes(value) ? (value as T) : undefined;
}

export function pageParam(params: SearchParams) {
  const page = Number.parseInt(param(params, "page"), 10);
  return Number.isFinite(page) && page > 0 ? Math.min(page, 10_000) : 1;
}

export function buildQuery(params: SearchParams, changes: Record<string, string | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...params, ...changes })) {
    const single = Array.isArray(value) ? value[0] : value;
    if (single) query.set(key, single);
  }
  return `?${query}`;
}

/** Escapes user text for a Postgres LIKE pattern. */
export const likePattern = (term: string) => `%${term.slice(0, 100).replace(/[\\%_]/g, "\\$&")}%`;
