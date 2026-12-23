import type { Locale } from "../i18n/routing";

/**
 * The automatic translation of an editor campaign in the review queue (B-66): null when the campaign has no
 * translation job. The name, the purpose and the story have the translation when the state is ready.
 */
export type Translation = { state: "pending" | "ready" | "failed"; error: string | null };

/** The language of the text of an editor campaign, null for a seed campaign, and its translation. */
export type Translated = { locale?: Locale | null; translation?: Translation | null };

/** The other language of a text. */
export const otherLocale = { en: "ms", ms: "en" } as const;

/**
 * The language of the text of a campaign page when it differs from the page: the original text in the other language,
 * because the translation failed or waits (#3242). Else undefined, and the text has the language of the page.
 */
export function originalLang(campaign: { original_locale?: Locale | null; translated?: boolean }, page: Locale) {
  const original = campaign.original_locale;
  return original && original !== page && !campaign.translated ? original : undefined;
}
