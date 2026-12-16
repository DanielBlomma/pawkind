import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { DonatePage } from "../../../../../components/DonatePage";
import { findCampaignView } from "../../../../../lib/campaigns";
import { parseAmount } from "../../../../../lib/donation";

interface Props {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ amount?: string | string[] }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  const t = await getTranslations({ locale });
  const view = findCampaignView(id);
  const title = view ? t("Donate.title", { animal: view.animal.name }) : t("Campaign.notFoundTitle");
  return { title: `${title} – ${t("Metadata.title")}` };
}

/** The amount step. A valid ?amount= (from Back or the Change link of the review page) fills in the form. */
export default async function Donate({ params, searchParams }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const view = findCampaignView(id);
  if (!view) notFound();
  const { amount } = await searchParams;
  const result = typeof amount === "string" ? parseAmount(amount) : undefined;
  return <DonatePage view={view} initialAmount={result && "amount" in result ? result.amount : undefined} />;
}
