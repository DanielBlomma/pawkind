import { createTranslator } from "next-intl";

import type { Locale } from "../i18n/routing";
import type { DraftTranslate } from "./storyTexts";

/** The translator of the draft texts in a language. The page has only the messages of its own language. */
export async function loadTranslate(locale: Locale): Promise<DraftTranslate> {
  const { default: messages } = await import(`../messages/${locale}.json`);
  const t = createTranslator({ locale, messages, namespace: "CampaignDraft" });
  return (key, values) => t(key, values);
}
