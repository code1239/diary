import AsyncStorage from "@react-native-async-storage/async-storage";
import type { RichTextDoc } from "@diary/shared";

/** Local copy of a new entry that hasn't reached the server yet (no internet, app killed…). */
export type Draft = { title: string; content: RichTextDoc; mood: number | null; entryDate: string; tags: string[]; savedAt: string };

const KEY = "defter.draft.new";

export const loadDraft = async (): Promise<Draft | null> => {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
};

export const saveDraft = (d: Omit<Draft, "savedAt">) =>
  AsyncStorage.setItem(KEY, JSON.stringify({ ...d, savedAt: new Date().toISOString() })).catch(() => {});

export const clearDraft = () => AsyncStorage.removeItem(KEY).catch(() => {});
