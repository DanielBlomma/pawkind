import { createTranslator } from "next-intl";

import type { Locale } from "../../i18n/routing";
import { makeDraft, type DraftFact } from "../../lib/campaignDraft";
import { formatMoney } from "../../lib/money";
import type { NewCampaign } from "../../lib/newCampaignStore";
import en from "../../messages/en.json";
import ms from "../../messages/ms.json";

export const locales: Locale[] = ["en", "ms"];

export const milo: NewCampaign = {
  id: "c1",
  animalName: "Milo",
  species: "cat",
  age: "2 years",
  careNeed: "Surgery on a broken leg",
  target: 1500,
  evidenceName: "vet-estimate.pdf",
  photo: "data:image/jpeg;base64,AAAA",
};

/** The draft in a locale, made with the real message files. */
export function draftOf(campaign: NewCampaign, locale: Locale) {
  const messages = locale === "en" ? en : ms;
  const t = createTranslator({ locale, messages, namespace: "CampaignDraft" });
  return makeDraft(campaign, (key, values) => t(key, values), locale);
}

/** Each locale and species, with and without an age. */
export const cases = locales.flatMap((locale) =>
  (["cat", "dog", "other"] as const).flatMap((species) => [true, false].map((age) => ({ locale, species, age }))),
);

/** The text of an entered fact in the draft. An empty fact has no text. */
export const valueOf = (c: NewCampaign, fact: DraftFact, locale: Locale) =>
  fact === "target" ? formatMoney(c.target, locale).replace("\u00a0", " ") : c[fact].trim();
