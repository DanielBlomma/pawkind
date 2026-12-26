import type { Metadata } from "next";
import { Page } from "@pawkind/design-system";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { CampaignLoadError } from "../../../../../../components/CampaignLoadError";
import { DonateReviewPage } from "../../../../../../components/DonateReviewPage";
import { redirect } from "../../../../../../i18n/navigation";
import { fetchStepView } from "../../../../../../lib/campaignStep";
import { parseAmount } from "../../../../../../lib/donation";
import { uuidPattern } from "../../../../../../lib/donationSteps";
import { parseMethod } from "../../../../../../lib/paymentMethod";

interface Props {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<Partial<Record<"amount" | "method" | "key", string | string[]>>>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  const t = await getTranslations({ locale });
  const title = (await fetchStepView(id)) ? t("Donate.reviewTitle") : t("Campaign.loadErrorTitle");
  return { title: `${title} – ${t("Metadata.title")}` };
}

/**
 * The review step. Without a valid amount in the URL, it opens the amount step.
 * A key in the URL is from an earlier push: the donor cannot change the method.
 */
export default async function DonateReview({ params, searchParams }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const view = await fetchStepView(id);
  if (!view) return <Page><CampaignLoadError /></Page>;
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
