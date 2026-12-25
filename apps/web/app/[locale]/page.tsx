import { setRequestLocale } from "next-intl/server";

import { CampaignsChapter } from "../../components/discover/CampaignsChapter";
import { ClosingChapter } from "../../components/discover/ClosingChapter";
import { DiscoverHero } from "../../components/discover/DiscoverHero";
import { HowItWorks } from "../../components/discover/HowItWorks";
import { JoinCards } from "../../components/discover/JoinCards";
import { MapChapter } from "../../components/discover/MapChapter";
import { StoryChapter } from "../../components/discover/StoryChapter";
import type { Locale } from "../../i18n/routing";
import { discoverCampaigns } from "../../lib/discoverCampaigns";
import { pageMetadata } from "../../lib/pageTitle";
import { fetchShelters } from "../../lib/shelterList";

interface Props {
  params: Promise<{ locale: string }>;
}

export function generateMetadata({ params }: Props) {
  return pageMetadata(params, "discover");
}

/**
 * Discover (Daniel's artifact, #2776): the hero, Chapter 01 to 04 (01 is the shelter map, before Milo's story,
 * #3527), the cards for shelters and sponsors, and the closing part. Counts and amounts: the API.
 */
export default async function LocalePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [list, shelters] = await Promise.all([discoverCampaigns(locale as Locale), fetchShelters()]);
  return (
    <div className="discover">
      <DiscoverHero list={list} shelters={shelters} />
      <MapChapter shelters={shelters} list={list} />
      <StoryChapter list={list} />
      <CampaignsChapter list={list} />
      <HowItWorks />
      <JoinCards />
      <ClosingChapter />
    </div>
  );
}
