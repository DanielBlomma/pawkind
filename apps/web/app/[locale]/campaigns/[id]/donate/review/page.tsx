import type { Metadata } from "next";
import { Page } from "@pawkind/design-system";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { DonateReviewPage } from "../../../../../../components/DonateReviewPage";
import { redirect } from "../../../../../../i18n/navigation";
import { findCampaignView } from "../../../../../../lib/campaigns";
import { parseAmount } from "../../../../../../lib/donation";
import { uuidPattern } from "../../../../../../lib/donationSteps";
import { parseMethod } from "../../../../../../lib/paymentMethod";

interface Props {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ amount?: string | string[]; method?: string | string[]; key?: string | string[] }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  const t = await getTranslations({ locale });
  const title = findCampaignView(id) ? t("Donate.reviewTitle") : t("Campaign.notFoundTitle");
  return { title: `${title} – ${t("Metadata.title")}` };
}

/**
 * The review step. The amount comes only from the URL. Without a valid amount, the donor goes to the amount step.
 * A key in the URL is from an earlier push: then the method of the URL stays, and the donor cannot change it.
 */
export default async function DonateReview({ params, searchParams }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const view = findCampaignView(id);
  if (!view) notFound();
  const { amount, method, key } = await searchParams;
  const result = typeof amount === "string" ? parseAmount(amount) : undefined;
  if (!result || "error" in result) return redirect({ href: `/campaigns/${id}/donate`, locale });
  const locked = typeof key === "string" && uuidPattern.test(key);
  return (
    <Page>
      <DonateReviewPage view={view} amount={result.amount} method={parseMethod(method)} locked={locked} />
    </Page>
  );
}
