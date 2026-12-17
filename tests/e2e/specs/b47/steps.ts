import en from "../../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../../apps/web/messages/ms.json" with { type: "json" };

/** The tester's proof of B-47: a campaign URL with a bad percent encoding gives a 404 page, not HTTP 500. */

export const messages = { en, ms } as const;
export const locales = ["en", "ms"] as const;
export const otherLocale = { en: "ms", ms: "en" } as const;
export const suffixOf = (locale: "en" | "ms") => (locale === "en" ? "" : "-ms");
