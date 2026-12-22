import { setRequestLocale } from "next-intl/server";

import { CampaignsChapter } from "../../components/discover/CampaignsChapter";
import { ClosingChapter } from "../../components/discover/ClosingChapter";
import { DiscoverHero } from "../../components/discover/DiscoverHero";
import { HowItWorks } from "../../components/discover/HowItWorks";
import { JoinCards } from "../../components/discover/JoinCards";
import { StoryChapter } from "../../components/discover/StoryChapter";
import type { Locale } from "../../i18n/routing";
import { fetchCampaigns } from "../../lib/campaignApi";
import { noFilters } from "../../lib/campaigns";
import { pageMetadata } from "../../lib/pageTitle";

interface Props {
  params: Promise<{ locale: string }>;
}

export function generateMetadata({ params }: Props) {
  return pageMetadata(params, "discover");
}

/** Discover (Daniel's artifact, #2776): the hero, Chapter 01 to 03, the cards for shelters and sponsors, and the closing part. Counts and amounts: the API. */
export default async function LocalePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const list = await fetchCampaigns(noFilters, locale as Locale);
  return (
    <div className="discover">
      <DiscoverHero list={list} />
      <StoryChapter list={list} />
      <CampaignsChapter list={list} />
      <HowItWorks />
      <JoinCards />
      <ClosingChapter />
    </div>
  );
}
