const MAX_UI_LOGS = 200;

/**
 * SyncLogger writes to process.stdout (visible in `npm run dev` terminal)
 * and collects summarized entries for the UI via the DB progress field.
 *
 * Uses process.stdout.write() instead of console.log() because Next.js
 * after() callbacks swallow console.log in dev mode.
 */
export class SyncLogger {
  private uiLogs: string[] = [];

  /** Get the last N log entries for storing in the DB progress field */
  getLogs(): string[] {
    return this.uiLogs.slice(-MAX_UI_LOGS);
  }

  /** Write a line to the terminal (npm run dev output) */
  private terminal(line: string) {
    const ts = new Date().toISOString().slice(11, 23);
    process.stdout.write(`[Sync ${ts}] ${line}\n`);
  }

  /** Add a UI-visible log entry (short summary) + write to terminal */
  ui(message: string) {
    const ts = new Date().toISOString().slice(11, 19);
    const entry = `[${ts}] ${message}`;
    this.uiLogs.push(entry);
    this.terminal(message);
  }

  /** Log the Gemini request payload to terminal */
  geminiInput(label: string, payload: { subjects: string[]; bodyLengths: number[] }) {
    this.terminal(`--- ${label} INPUT ---`);
    this.terminal(`Subjects: ${JSON.stringify(payload.subjects)}`);
    this.terminal(`Body lengths: ${JSON.stringify(payload.bodyLengths)}`);
  }

  /** Log the Gemini response to terminal */
  geminiOutput(label: string, raw: string, parsed: unknown) {
    this.terminal(`--- ${label} OUTPUT (raw, ${raw.length} chars) ---`);
    // Print full raw output so user can see exactly what Gemini returned
    if (raw) {
      process.stdout.write(raw + "\n");
    }
    if (parsed) {
      this.terminal(`--- ${label} OUTPUT (parsed) ---`);
      process.stdout.write(JSON.stringify(parsed, null, 2) + "\n");
    }
  }

  /** Log a Gemini error to terminal + UI */
  geminiError(label: string, error: string) {
    this.terminal(`ERROR ${label}: ${error}`);
    this.ui(`ERROR ${label}: ${error}`);
  }

  /** Write a separator at the start of a new sync */
  clear() {
    this.terminal("========================================");
    this.terminal("Starting new sync");
    this.terminal("========================================");
  }
}
