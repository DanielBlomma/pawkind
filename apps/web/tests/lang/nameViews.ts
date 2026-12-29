import { campaignViews } from "../../lib/campaigns";
import { toView, type ApiCampaign } from "../../lib/apiCampaignView";
import type { CardCampaign, PublicView } from "../../lib/publicCampaign";
import { member } from "../campaign-step/member";

const view = (changes: object): PublicView => toView({ ...member, ...changes } as ApiCampaign<CardCampaign>);
const both = (name: string) => ({ en: name, ms: name });

/** The page, the campaign, its name on that page and the lang that the name must have. */
export const cases = [
  { locale: "ms", kind: "English original", view: view({}), name: "Help Kiki see", lang: "en" },
  { locale: "en", kind: "Malay original", view: view({ name: both("Bantu Kiki"), original_locale: "ms" }), name: "Bantu Kiki", lang: "ms" },
  { locale: "en", kind: "English original", view: view({}), name: "Help Kiki see", lang: null },
  { locale: "ms", kind: "translated", view: view({ name: { en: "Help Kiki see", ms: "Bantu Kiki" }, translated: true }), name: "Bantu Kiki", lang: null },
  { locale: "en", kind: "demo", view: campaignViews[0], name: campaignViews[0].campaign.name.en, lang: null },
  { locale: "ms", kind: "demo", view: campaignViews[0], name: campaignViews[0].campaign.name.ms, lang: null },
] as const;
