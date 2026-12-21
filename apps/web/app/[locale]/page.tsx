import { setRequestLocale } from "next-intl/server";

import { CampaignsChapter } from "../../components/discover/CampaignsChapter";
import { ClosingChapter } from "../../components/discover/ClosingChapter";
import { DiscoverHero } from "../../components/discover/DiscoverHero";
import { FeaturedCampaign } from "../../components/discover/FeaturedCampaign";
import { HowItWorks } from "../../components/discover/HowItWorks";
import { StoryChapter } from "../../components/discover/StoryChapter";
import type { Locale } from "../../i18n/routing";
import { discoverCampaigns } from "../../lib/discoverCampaigns";
import { pageMetadata } from "../../lib/pageTitle";

interface Props {
  params: Promise<{ locale: string }>;
}

export function generateMetadata({ params }: Props) {
  return pageMetadata(params, "discover");
}

/** Discover (#2551): the hero, Chapters 01 to 04 and the closing part. The amounts and counts come from the API. */
export default async function LocalePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { list, featured } = await discoverCampaigns(locale as Locale);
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
