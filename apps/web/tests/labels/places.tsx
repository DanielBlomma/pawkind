import { BrowseCard } from "../../components/BrowseCard";
import { CampaignHero } from "../../components/CampaignHero";
import { FeaturedCampaign } from "../../components/discover/FeaturedCampaign";
import type { LabelKey } from "../../lib/campaignLabels";
import { apiView } from "../api-pages/apiView";

/** The three places of the labels (B-73), each with the API test campaign and the given labels. */
export const all: LabelKey[] = ["needsExtraHelp", "almostThere", "verifiedNeed", "new"];
export const text = {
  en: ["Needs extra help", "Almost there", "Verified need", "New"],
  ms: ["Perlu bantuan tambahan", "Hampir tercapai", "Keperluan disahkan", "Baharu"],
};
const view = (labels?: LabelKey[]) => ({ ...apiView, labels });
export const places = {
  card: (labels?: LabelKey[], locale: "en" | "ms" = "en") => <ul><BrowseCard view={view(labels)} locale={locale} /></ul>,
  featured: (labels?: LabelKey[]) => <FeaturedCampaign view={view(labels)} />,
  page: (labels?: LabelKey[]) => <CampaignHero view={view(labels)} />,
};
export const shown = () => [...document.querySelectorAll(".campaign-labels > li")].map((item) => item.textContent);
