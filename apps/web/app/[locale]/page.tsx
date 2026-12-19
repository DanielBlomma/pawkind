import { setRequestLocale } from "next-intl/server";

import { CampaignsChapter } from "../../components/discover/CampaignsChapter";
import { ClosingChapter } from "../../components/discover/ClosingChapter";
import { DiscoverHero } from "../../components/discover/DiscoverHero";
import { FeaturedCampaign } from "../../components/discover/FeaturedCampaign";
import { HowItWorks } from "../../components/discover/HowItWorks";
import { StoryChapter } from "../../components/discover/StoryChapter";
import type { Locale } from "../../i18n/routing";
import { fetchCampaign, fetchCampaigns } from "../../lib/campaignApi";
import { noFilters } from "../../lib/campaigns";
import { pageMetadata } from "../../lib/pageTitle";

interface Props {
  params: Promise<{ locale: string }>;
}

/** The campaign of Chapter 02. The hero links to its story. */
const featuredId = "milo-vaccines";

export function generateMetadata({ params }: Props) {
  return pageMetadata(params, "discover");
}

/** Discover (#2551): the hero, Chapters 01 to 04 and the closing part. The amounts and counts come from the API. */
export default async function LocalePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [list, featured] = await Promise.all([fetchCampaigns(noFilters, locale as Locale), fetchCampaign(featuredId)]);
  return (
    <div className="discover">
      <DiscoverHero list={list} />
      <StoryChapter />
      {featured && featured !== "not-found" && <FeaturedCampaign view={featured} />}
      <CampaignsChapter list={list} />
      <HowItWorks />
      <ClosingChapter />
    </div>
  );
}
