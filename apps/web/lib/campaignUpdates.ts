/** An update of a campaign (B-14). The demo store keeps the updates of the demo shelter (lib/demo). */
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

/** The maximum length of the text. */
export const updateTextMax = 1000;

export function isStoredUpdate(value: unknown): value is StoredUpdate {
  const item = value as StoredUpdate | null;
  if (typeof item !== "object" || item === null) return false;
  const texts = [item.id, item.campaignId, item.date, item.text].every((text) => typeof text === "string");
  const photo = item.photo === undefined || (typeof item.photo === "string" && item.photo.startsWith("data:image/"));
  return texts && photo;
}
