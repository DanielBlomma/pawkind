import type { Metadata } from "next";
import { Page } from "@pawkind/design-system";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { CampaignLoadError } from "../../../../../../components/CampaignLoadError";
import { DonateReceiptPage } from "../../../../../../components/DonateReceiptPage";
import { fetchStepView } from "../../../../../../lib/campaignStep";
import { receiptLogin } from "../../../../../../lib/receiptLogin";

interface Props {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ ref?: string | string[] }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  const t = await getTranslations({ locale });
  const title = (await fetchStepView(id)) ? t("Donate.receiptPageTitle") : t("Campaign.loadErrorTitle");
  return { title: `${title} – ${t("Metadata.title")}` };
}

/**
 * The receipt step. The reference comes from the URL, and the receipt from the storage of the browser tab. The login
 * gives the donor account part and the Follow of a donor (B-119).
 */
export default async function DonateReceipt({ params, searchParams }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const view = await fetchStepView(id);
  if (!view) return <Page><CampaignLoadError /></Page>;
  const { ref } = await searchParams;
  const login = await receiptLogin(view.campaign.id);
  return (
    <Page>
      <DonateReceiptPage view={view} reference={typeof ref === "string" ? ref : ""} login={login} />
    </Page>
  );
}
