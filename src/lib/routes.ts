const PROTECTED = [
  "/dashboard",
  "/boards",
  "/goals",
  "/habits",
  "/tasks",
  "/analytics",
  "/journal",
  "/assistant",
  "/settings",
  "/onboarding",
];
const GUEST_ONLY = ["/login", "/signup"];

const matches = (path: string, roots: string[]) =>
  roots.some((root) => path === root || path.startsWith(`${root}/`));

export const isProtectedPath = (path: string) => matches(path, PROTECTED);
export const isGuestOnlyPath = (path: string) => matches(path, GUEST_ONLY);

/** Only same-origin relative paths are allowed as post-login destinations. */
export function safeNextPath(next: string | null | undefined, fallback = "/dashboard") {
  if (!next || !next.startsWith("/")) return fallback;
  try {
    const base = "http://internal.invalid";
    const url = new URL(next, base);
    return url.origin === base ? url.pathname + url.search : fallback;
  } catch {
    return fallback;
  }
}
