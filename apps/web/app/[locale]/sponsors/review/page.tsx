import type { Metadata } from "next";
import { Page } from "@pawkind/design-system";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { CampaignLoadError } from "../../../../components/CampaignLoadError";
import { SponsorReviewPage } from "../../../../components/SponsorReviewPage";
import { redirect } from "../../../../i18n/navigation";
import { parseAmount } from "../../../../lib/donation";
import { fetchReviewViews } from "../../../../lib/sponsorReview";
import { sponsorshipLimits } from "../../../../lib/sponsorship";

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Partial<Record<"campaigns" | "amount" | "key", string | string[]>>>;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale } = await params;
  const { campaigns, key } = await searchParams;
  const t = await getTranslations({ locale });
  const views = await fetchReviewViews(campaigns, key, locale);
  return { title: `${t(views ? "Sponsors.reviewTitle" : "Campaign.loadErrorTitle")} – ${t("Metadata.title")}` };
}

/** The review step. Without a valid choice, it opens the discovery page. */
export default async function SponsorReview({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { campaigns, amount, key } = await searchParams;
  const result = typeof amount === "string" ? parseAmount(amount, sponsorshipLimits) : undefined;
  if (!result || "error" in result) return redirect({ href: "/sponsors", locale });
  const views = await fetchReviewViews(campaigns, key, locale);
  if (!views) return <Page><CampaignLoadError /></Page>;
  if (views.length === 0) return redirect({ href: "/sponsors", locale });
  const campaignIds = views.map(({ campaign }) => campaign.id);
  return (
    <Page className="sponsor-page">
      <SponsorReviewPage choice={{ campaignIds, amount: result.amount }} views={views} />
    </Page>
  );
}
