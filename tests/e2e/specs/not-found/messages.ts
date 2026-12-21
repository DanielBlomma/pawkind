import en from "../../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../../apps/web/messages/ms.json" with { type: "json" };

export { en, ms };
export const messages = { en, ms } as const;
export type Locale = keyof typeof messages;
export const otherLocale = { en: "ms", ms: "en" } as const;

function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}

/** All texts of each message file. */
export const localeStrings: Record<string, Set<string>> = { en: new Set(strings(en)), ms: new Set(strings(ms)) };
