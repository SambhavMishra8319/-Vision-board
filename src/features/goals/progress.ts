/**
 * Share of milestones completed, or null when there are none. Mirrors the
 * milestone_progress() SQL function, which is the source of truth on save.
 */
export function milestoneProgress(milestones: { is_completed: boolean }[]): number | null {
  if (milestones.length === 0) return null;
  const done = milestones.filter((m) => m.is_completed).length;
  return Math.round((100 * done) / milestones.length);
}
