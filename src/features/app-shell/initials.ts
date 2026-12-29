export function initials(name: string) {
  const letters = name.trim().split(/\s+/).filter(Boolean).map((w) => w[0]);
  return (letters.length > 1 ? letters[0] + letters[letters.length - 1] : (letters[0] ?? "?")).toUpperCase();
}
