import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { DonateReviewPage } from "../../../../../../components/DonateReviewPage";
import { redirect } from "../../../../../../i18n/navigation";
import { findCampaignView } from "../../../../../../lib/campaigns";
import { parseAmount } from "../../../../../../lib/donation";

interface Props {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ amount?: string | string[] }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  const t = await getTranslations({ locale });
  const title = findCampaignView(id) ? t("Donate.reviewTitle") : t("Campaign.notFoundTitle");
  return { title: `${title} – ${t("Metadata.title")}` };
}

/** The review step. The amount comes only from the URL. Without a valid amount, the donor goes to the amount step. */
export default async function DonateReview({ params, searchParams }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const view = findCampaignView(id);
  if (!view) notFound();
  const { amount } = await searchParams;
  const result = typeof amount === "string" ? parseAmount(amount) : undefined;
  if (!result || "error" in result) return redirect({ href: `/campaigns/${id}/donate`, locale });
  return <DonateReviewPage view={view} amount={result.amount} />;
}
