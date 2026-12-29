/** An expected failure whose message is safe to show to the user. */
export class UserError extends Error {}

/** Wraps a Supabase/Postgres error. `details` is dropped: it can contain row data. */
export class DbError extends Error {
  readonly code: string;
  constructor(error: { message: string; code?: string }) {
    super(error.message);
    this.name = "DbError";
    this.code = error.code ?? "unknown";
  }
}

const FRIENDLY: Record<string, string> = {
  "23505": "That already exists.",
  "23503": "The linked item no longer exists.",
  "23514": "Some of those values are not allowed.",
  "42501": "You don't have access to that.",
  PGRST116: "We couldn't find that. It may have been deleted.",
};

export function toUserMessage(error: unknown): string {
  if (error instanceof UserError) return error.message;
  if (error instanceof DbError && FRIENDLY[error.code]) return FRIENDLY[error.code];
  return "Something went wrong. Please try again.";
}

/** Returns data or throws DbError. */
export function unwrap<T>(result: {
  data: T;
  error: { message: string; code?: string } | null;
}): NonNullable<T> {
  if (result.error) throw new DbError(result.error);
  if (result.data === null || result.data === undefined) {
    throw new DbError({ message: "No rows", code: "PGRST116" });
  }
  return result.data;
}
