import type { Metadata } from "next";
import { Page } from "@pawkind/design-system";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { SponsorReviewPage } from "../../../../components/SponsorReviewPage";
import { redirect } from "../../../../i18n/navigation";
import { parseAmount } from "../../../../lib/donation";
import { parseCampaignIds, sponsorshipLimits } from "../../../../lib/sponsorship";

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ campaigns?: string | string[]; amount?: string | string[] }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return { title: `${t("Sponsors.reviewTitle")} – ${t("Metadata.title")}` };
}

/** The review step. The selection and the amount come only from the URL. Without a valid choice, the sponsor goes to the discovery page. */
export default async function SponsorReview({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { campaigns, amount } = await searchParams;
  const campaignIds = parseCampaignIds(typeof campaigns === "string" ? campaigns : undefined);
  const result = typeof amount === "string" ? parseAmount(amount, sponsorshipLimits) : undefined;
  if (campaignIds.length === 0 || !result || "error" in result) return redirect({ href: "/sponsors", locale });
  return (
    <Page className="sponsor-page">
      <SponsorReviewPage choice={{ campaignIds, amount: result.amount }} />
    </Page>
  );
}
