/** The updates that the demo shelter published (B-14), in the sessionStorage of the tab (#2330). Only "Approve and publish" saves one. */
export interface StoredUpdate {
  id: string;
  campaignId: string;
  /** The local date of the publication as YYYY-MM-DD. */
  date: string;
  /** Plain text, never HTML (#2135). */
  text: string;
  /** An optional small JPEG data URL. */
  photo?: string;
}

export const campaignUpdatesKey = "pawkind-campaign-updates";

/** The maximum length of the text. */
export const updateTextMax = 1000;

function isStoredUpdate(value: unknown): value is StoredUpdate {
  const item = value as StoredUpdate | null;
  if (typeof item !== "object" || item === null) return false;
  const texts = [item.id, item.campaignId, item.date, item.text].every((text) => typeof text === "string");
  const photo = item.photo === undefined || (typeof item.photo === "string" && item.photo.startsWith("data:image/"));
  return texts && photo;
}

/** The stored updates, the newest first. Text that is not an update list gives no updates. */
export function parseUpdates(stored: string | null | undefined): StoredUpdate[] {
  if (!stored) return [];
  try {
    const value: unknown = JSON.parse(stored);
    return Array.isArray(value) ? value.filter(isStoredUpdate) : [];
  } catch {
    return [];
  }
}

/** The stored text, or null when the browser does not allow the storage. */
export function readStoredUpdates(): string | null {
  try {
    return sessionStorage.getItem(campaignUpdatesKey);
  } catch {
    return null;
  }
}

/** Keeps an update as the first of the list. It throws when the storage is not allowed or full. */
export function saveUpdate(update: Omit<StoredUpdate, "id">): StoredUpdate {
  const saved: StoredUpdate = { id: crypto.randomUUID(), ...update };
  const list = [saved, ...parseUpdates(sessionStorage.getItem(campaignUpdatesKey))];
  sessionStorage.setItem(campaignUpdatesKey, JSON.stringify(list));
  return saved;
}
