/** The board was saved elsewhere since we loaded it. */
export class ConflictError extends Error {
  constructor(readonly serverVersion: number) {
    super("This board was changed in another tab or device.");
  }
}
/** Retrying cannot help (deleted board, expired session, invalid data). */
export class PermanentSaveError extends Error {}

export type SaveStatus = "saved" | "unsaved" | "saving" | "error" | "conflict";
export type SaveState = { status: SaveStatus; message?: string };

type Options<T> = {
  version: number;
  save: (value: T, version: number) => Promise<{ version: number }>;
  onState: (state: SaveState) => void;
  delay?: number;
  retryBase?: number;
  retryMax?: number;
};

/**
 * Debounced, single-flight autosave with retry and optimistic concurrency.
 * Framework-free so it can be tested without React.
 */
export class Autosaver<T> {
  private pending: { value: T } | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private inFlight: Promise<boolean> | null = null;
  private failures = 0;
  private conflict: number | null = null;
  private version: number;

  constructor(private readonly options: Options<T>) {
    this.version = options.version;
  }

  get currentVersion() {
    return this.version;
  }
  get hasUnsaved() {
    return this.pending !== null || this.inFlight !== null;
  }

  schedule(value: T) {
    this.pending = { value };
    if (this.conflict !== null) return;
    this.options.onState({ status: "unsaved" });
    this.arm(this.options.delay ?? 1500);
  }

  /** Saves now. Resolves true only when everything is stored on the server. */
  async flush(): Promise<boolean> {
    this.disarm();
    while (this.inFlight) await this.inFlight;
    if (this.conflict !== null) return false;
    if (!this.pending) return true;
    this.inFlight = this.run();
    const ok = await this.inFlight;
    return ok && this.pending ? this.flush() : ok;
  }

  /** Resolves a conflict by replacing the server copy with ours. */
  overwrite() {
    if (this.conflict === null) return Promise.resolve(true);
    this.version = this.conflict;
    this.conflict = null;
    return this.flush();
  }

  dispose() {
    this.disarm();
  }

  private arm(ms: number) {
    this.disarm();
    this.timer = setTimeout(() => void this.flush(), ms);
  }
  private disarm() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  private async run(): Promise<boolean> {
    const job = this.pending!;
    this.pending = null;
    this.options.onState({ status: "saving" });
    try {
      const result = await this.options.save(job.value, this.version);
      this.version = result.version;
      this.failures = 0;
      this.inFlight = null;
      if (!this.pending) this.options.onState({ status: "saved" });
      return true;
    } catch (error) {
      this.inFlight = null;
      // Keep the newest value: edits made while saving win over the failed job.
      this.pending ??= job;
      const message = error instanceof Error ? error.message : "Could not save.";
      if (error instanceof ConflictError) {
        this.conflict = error.serverVersion;
        this.options.onState({ status: "conflict", message });
      } else {
        this.options.onState({ status: "error", message });
        if (!(error instanceof PermanentSaveError)) {
          const { retryBase = 2000, retryMax = 30000 } = this.options;
          this.arm(Math.min(retryMax, retryBase * 2 ** this.failures++));
        }
      }
      return false;
    }
  }
}
