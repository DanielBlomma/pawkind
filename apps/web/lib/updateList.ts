import type { StoredUpdate } from "./campaignUpdates";

/** One update as the campaign page shows it. The text is in the locale of the page or as the shelter wrote it. */
export interface ShownUpdate {
  key: string;
  date: string;
  text: string;
  photo?: string;
}

/**
 * The updates of one campaign, the newest date first: the published updates of this tab and the fixture updates.
 * On the same date, the updates of this tab come first, because the shelter published them last.
 */
export function updateList(fixture: readonly ShownUpdate[], stored: readonly StoredUpdate[], campaignId: string) {
  const published: ShownUpdate[] = stored
    .filter((update) => update.campaignId === campaignId)
    .map(({ id, date, text, photo }) => ({ key: id, date, text, photo }));
  return [...published, ...fixture].sort((a, b) => b.date.localeCompare(a.date));
}
