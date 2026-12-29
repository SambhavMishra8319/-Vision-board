export type History<T> = {
  past: T[];
  present: T;
  future: T[];
  /** Identifies a continuous gesture (e.g. dragging a slider) for coalescing. */
  key: string | null;
  at: number;
};

const LIMIT = 100;
const COALESCE_MS = 800;

export const createHistory = <T>(present: T): History<T> => ({
  past: [],
  present,
  future: [],
  key: null,
  at: 0,
});

/** Records a change. Rapid changes sharing a key collapse into one undo step. */
export function commit<T>(h: History<T>, next: T, key: string | null = null, now = Date.now()): History<T> {
  if (next === h.present) return h;
  if (key !== null && key === h.key && now - h.at < COALESCE_MS && h.past.length > 0) {
    return { ...h, present: next, future: [], at: now };
  }
  return {
    past: [...h.past, h.present].slice(-LIMIT),
    present: next,
    future: [],
    key,
    at: now,
  };
}

export function undo<T>(h: History<T>): History<T> {
  if (h.past.length === 0) return h;
  return {
    past: h.past.slice(0, -1),
    present: h.past[h.past.length - 1],
    future: [h.present, ...h.future],
    key: null,
    at: 0,
  };
}

export function redo<T>(h: History<T>): History<T> {
  if (h.future.length === 0) return h;
  return {
    past: [...h.past, h.present],
    present: h.future[0],
    future: h.future.slice(1),
    key: null,
    at: 0,
  };
}
