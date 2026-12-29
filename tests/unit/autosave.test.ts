import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Autosaver, ConflictError, PermanentSaveError } from "@/features/studio/lib/autosave";

function setup(save: (value: string, version: number) => Promise<{ version: number }>) {
  const states: string[] = [];
  const mock = vi.fn(save);
  const saver = new Autosaver<string>({ version: 1, save: mock, onState: (s) => states.push(s.status), delay: 1000, retryBase: 2000 });
  return { saver, states, save: mock };
}
const ok = async (_: string, version: number) => ({ version: version + 1 });

describe("Autosaver", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("debounces a burst of edits into one save of the last value", async () => {
    const { saver, save, states } = setup(ok);
    saver.schedule("a");
    await vi.advanceTimersByTimeAsync(500);
    saver.schedule("b");
    await vi.advanceTimersByTimeAsync(1000);
    expect(save).toHaveBeenCalledExactlyOnceWith("b", 1);
    expect(states.at(-1)).toBe("saved");
    expect(saver.hasUnsaved).toBe(false);
  });

  it("saves edits made during a save, using the new version", async () => {
    let finish!: () => void;
    const { saver, save, states } = setup((_, v) => new Promise((r) => (finish = () => r({ version: v + 1 }))));
    saver.schedule("a");
    const done = saver.flush();
    saver.schedule("b");
    finish();
    await vi.advanceTimersByTimeAsync(0);
    expect(states).not.toContain("saved");
    finish();
    expect(await done).toBe(true);
    expect(save.mock.calls).toEqual([["a", 1], ["b", 2]]);
  });

  it("keeps work after a failure and retries until it succeeds", async () => {
    let online = false;
    const { saver, save, states } = setup(async (value, v) => {
      if (!online) throw new Error("offline");
      return ok(value, v);
    });
    saver.schedule("a");
    await vi.advanceTimersByTimeAsync(1000);
    expect(states.at(-1)).toBe("error");
    expect(saver.hasUnsaved).toBe(true);
    online = true;
    await vi.advanceTimersByTimeAsync(2000);
    expect(save).toHaveBeenLastCalledWith("a", 1);
    expect(states.at(-1)).toBe("saved");
  });

  it("does not retry permanent failures", async () => {
    const { saver, save } = setup(async () => {
      throw new PermanentSaveError("gone");
    });
    saver.schedule("a");
    await vi.advanceTimersByTimeAsync(120_000);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("stops on a conflict until the user overwrites", async () => {
    const { saver, save, states } = setup(async (value, v) => {
      if (v < 7) throw new ConflictError(7);
      return ok(value, v);
    });
    saver.schedule("mine");
    expect(await saver.flush()).toBe(false);
    expect(states.at(-1)).toBe("conflict");
    saver.schedule("mine 2");
    await vi.advanceTimersByTimeAsync(60_000);
    expect(save).toHaveBeenCalledTimes(1);
    expect(await saver.overwrite()).toBe(true);
    expect(save).toHaveBeenLastCalledWith("mine 2", 7);
    expect(saver.currentVersion).toBe(8);
  });

  it("concurrent flushes never report success early", async () => {
    let finish!: () => void;
    const { saver } = setup((_, v) => new Promise((r) => (finish = () => r({ version: v + 1 }))));
    saver.schedule("a");
    void saver.flush();
    saver.schedule("b");
    const settled = vi.fn();
    void saver.flush().then(settled);
    void saver.flush().then(settled);
    finish();
    await vi.advanceTimersByTimeAsync(0);
    expect(settled).not.toHaveBeenCalled();
    finish();
    await vi.advanceTimersByTimeAsync(0);
    expect(settled).toHaveBeenCalledTimes(2);
  });
});
