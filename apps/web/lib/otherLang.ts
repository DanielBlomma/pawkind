import type { Locale } from "../i18n/routing";

/** The language of a text when it is not the language of the page, for the lang attribute (WCAG 3.1.2), else undefined. */
export const otherLang = (lang: Locale | undefined, page: Locale) => (lang && lang !== page ? lang : undefined);
