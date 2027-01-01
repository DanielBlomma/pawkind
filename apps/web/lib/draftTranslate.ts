import { createTranslator } from "next-intl";

import type { Locale } from "../i18n/routing";
import { CampaignDraft as en } from "../messages/en.json";
import { CampaignDraft as ms } from "../messages/ms.json";
import type { DraftTranslate } from "./storyTexts";

const translators = {
  en: createTranslator({ locale: "en", messages: { CampaignDraft: en }, namespace: "CampaignDraft" }),
  ms: createTranslator({ locale: "ms", messages: { CampaignDraft: ms }, namespace: "CampaignDraft" }),
};

/** The translator of the draft template in the language of the text, which can be another one than the page language (B-196). */
export const draftTranslate = (locale: Locale): DraftTranslate => (key, values) => translators[locale](key, values);
