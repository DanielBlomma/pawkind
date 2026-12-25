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

/** The language in which the shelter wrote a public text (null: not known), and if the page shows its translation. */
export type TextSource = { original_locale?: Locale | null; translated?: boolean };

/**
 * The language of a public text of a shelter when it differs from the page: the original text in the other language,
 * because the translation failed or waits (#3242). Else undefined, and the text has the language of the page.
 */
export function originalLang(text: TextSource, page: Locale) {
  const original = text.original_locale;
  return original && original !== page && !text.translated ? original : undefined;
}
