import type { Locale } from "../i18n/routing";
import type { CampaignUpdate } from "./campaignTypes";
import type { DemoUpdate } from "./demo/demoTypes";
import { otherLang } from "./otherLang";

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
 * The updates of one campaign, the newest date first: the published demo updates (stored) and the fixture updates.
 * On the same date, the demo updates come first, because the shelter sent them last.
 */
export function updateList(fixture: readonly ShownUpdate[], stored: readonly DemoUpdate[], campaignId: string, page: Locale) {
  const published: ShownUpdate[] = stored
    .filter((update) => update.campaignId === campaignId)
    .map(({ id, date, text, photo, locale }) => ({ key: id, date, text, photo, lang: otherLang(locale, page) }));
  return [...published, ...fixture].sort((a, b) => b.date.localeCompare(a.date));
}

/** The updates of the API in the language of the page. The key is the index, because two updates can have the same date. */
export const shownUpdates = (updates: readonly CampaignUpdate[], page: Locale): ShownUpdate[] =>
  updates.map((update, index) => ({ key: `${index}`, date: update.date, text: update.text[page], lang: langOf(update, page) }));
