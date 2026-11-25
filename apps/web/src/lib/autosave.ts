"use client";

import { docToText, type Entry, type RichTextDoc } from "@diary/shared";
import { api, errCode } from "./client-api";

export type EntryFields = { title: string; content: RichTextDoc; mood: number | null; entryDate: string; tags: string[] };
export type SaveStatus = "idle" | "dirty" | "saving" | "saved" | "error";

const DELAY_MS = 1500;

export function isBlank(f: EntryFields) {
  return !f.title.trim() && !docToText(f.content).trim() && f.mood === null && f.tags.length === 0;
}

/**
 * Debounced autosave for one entry. The first non-blank save creates the entry (POST),
 * later ones PATCH it. Saves never overlap; edits made during a save go out in the next one.
 */
export class Autosaver {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private inFlight: Promise<void> | null = null;
  private dirty = false;

  constructor(
    public id: string | null,
    private latest: EntryFields,
    private on: { status: (s: SaveStatus) => void; error: (code: string | null) => void; created: (id: string) => void },
  ) {}

  change(fields: EntryFields) {
    this.latest = fields;
    this.dirty = true;
    this.on.status("dirty");
    this.schedule();
  }

  private schedule() {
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
        if (this.id) await api(`/entries/${this.id}`, { method: "PATCH", json: f });
        else {
          const { entry } = await api<{ entry: Entry }>("/entries", { method: "POST", json: f });
          this.id = entry.id;
          this.on.created(entry.id);
        }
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
    // After a failure, wait for the next edit or an explicit retry instead of looping.
    if (this.dirty && !failed) this.schedule();
  }

  /** Waits for any running save; used before deleting. */
  async settle() {
    if (this.timer) clearTimeout(this.timer);
    this.dirty = false;
    await this.inFlight;
  }

  /** Best-effort send when the page is hidden or left; survives the page unloading. */
  flush() {
    if (this.timer) clearTimeout(this.timer);
    if (!this.dirty) return;
    const f = this.latest;
    if (!this.id && (isBlank(f) || this.inFlight)) return; // a create in flight would be duplicated
    fetch(this.id ? `/api/v1/entries/${this.id}` : "/api/v1/entries", {
      method: this.id ? "PATCH" : "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(f),
      keepalive: true,
    });
    this.dirty = false;
  }

  get pending() {
    return this.dirty || this.inFlight !== null;
  }
}
