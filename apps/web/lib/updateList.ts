import type { Locale } from "../i18n/routing";
import type { StoredUpdate } from "./campaignUpdates";
import type { CampaignUpdate } from "./campaignTypes";

/** One update as the campaign page shows it. The text is in the locale of the page or as the shelter wrote it. */
export interface ShownUpdate {
  key: string;
  date: string;
  text: string;
  photo?: string;
  /** The language of the text when it is not the language of the page (WCAG 3.1.2). */
  lang?: Locale;
}

/** The language of an update text when it is not the language of the page, else undefined. */
export const langOf = (update: CampaignUpdate, page: Locale) => (update.locale && update.locale !== page ? update.locale : undefined);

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

/** The updates of the API in the language of the page. The key is the index, because two updates can have the same date. */
export const shownUpdates = (updates: readonly CampaignUpdate[], page: Locale): ShownUpdate[] =>
  updates.map((update, index) => ({ key: `${index}`, date: update.date, text: update.text[page], lang: langOf(update, page) }));
