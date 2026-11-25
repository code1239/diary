import { docToText, type Entry, type RichTextDoc } from "@diary/shared";
import { api, errCode } from "./api";
import { clearDraft, saveDraft } from "./drafts";

export type EntryFields = { title: string; content: RichTextDoc; mood: number | null; entryDate: string; tags: string[] };
export type SaveStatus = "idle" | "dirty" | "saving" | "saved" | "error";

const DELAY_MS = 1500;

export const isBlank = (f: EntryFields) =>
  !f.title.trim() && !docToText(f.content).trim() && f.mood === null && f.tags.length === 0;

/**
 * Debounced autosave (same behaviour as the web editor). A new entry is also mirrored to a
 * local draft until the server has it, so nothing is lost without internet.
 */
export class Autosaver {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private inFlight: Promise<void> | null = null;
  private dirty = false;

  constructor(
    public id: string | null,
    private latest: EntryFields,
    private on: { status: (s: SaveStatus) => void; error: (code: string | null) => void; saved: (e: Entry) => void },
  ) {}

  change(fields: EntryFields) {
    this.latest = fields;
    this.dirty = true;
    this.on.status("dirty");
    if (!this.id && !isBlank(fields)) void saveDraft(fields);
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.save(), DELAY_MS);
  }

  async save(): Promise<void> {
    if (this.timer) clearTimeout(this.timer);
    if (this.inFlight) {
      await this.inFlight;
      if (!this.dirty) return;
    }
    const f = this.latest;
    if (!this.id && isBlank(f)) return;
    this.dirty = false;
    this.on.status("saving");
    let failed = false;
    this.inFlight = (async () => {
      try {
        const { entry } = this.id
          ? await api<{ entry: Entry }>(`/entries/${this.id}`, { method: "PATCH", json: f })
          : await api<{ entry: Entry }>("/entries", { method: "POST", json: f });
        if (!this.id) await clearDraft();
        this.id = entry.id;
        this.on.saved(entry);
        this.on.error(null);
        this.on.status(this.dirty ? "dirty" : "saved");
      } catch (e) {
        failed = true;
        this.dirty = true;
        this.on.status("error");
        this.on.error(errCode(e));
      }
    })();
    await this.inFlight;
    this.inFlight = null;
    if (this.dirty && !failed) {
      this.timer = setTimeout(() => void this.save(), DELAY_MS);
    }
  }

  /** Stops pending work; used before deleting and when leaving the screen. */
  async settle() {
    if (this.timer) clearTimeout(this.timer);
    await this.inFlight;
  }

  get pending() {
    return this.dirty || this.inFlight !== null;
  }
}
