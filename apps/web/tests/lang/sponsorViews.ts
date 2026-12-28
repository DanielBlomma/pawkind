import type { Locale } from "../../i18n/routing";
import { campaignViews } from "../../lib/campaigns";
import type { PublicView } from "../../lib/publicCampaign";
import { apiView } from "../api-pages/apiView";
import { member } from "../campaign-step/member";

const { animal, shelter, ...kiki } = member;

/** The text of the shelter in each language. */
export const kikiText = {
  en: { name: member.name.en, purpose: member.purpose.en },
  ms: { name: "Bantu Kiki melihat", purpose: "Pembedahan mata" },
};
const both = (text: string) => ({ en: text, ms: text });

/** Kiki: the campaign of a member with only the text of the shelter, in one language. */
const original = (language: Locale): PublicView => ({
  campaign: {
    ...kiki,
    name: both(kikiText[language].name),
    purpose: both(kikiText[language].purpose),
    cause: "medical",
    original_locale: language,
  },
  animal: { ...animal, species: "cat" },
  shelter: { ...shelter, location: "sabah" },
});
/** The campaign of a member with the automatic translation. */
const translated = (language: Locale): PublicView => ({
  ...apiView,
  campaign: { ...apiView.campaign, cause: "medical", original_locale: language, translated: true },
});
const demo = campaignViews.filter(({ campaign }) => campaign.id === "milo-vaccines");

/** Three open medical campaigns, so each one is also in "Recommended for you". */
export const sponsorViews = (language: Locale) => [original(language), ...demo, translated(language)];
