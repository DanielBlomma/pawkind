import type { Metadata } from "next";
import { Page } from "@pawkind/design-system";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { SponsorConfirmationPage } from "../../../../components/SponsorConfirmationPage";

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ ref?: string | string[] }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return { title: `${t("Sponsors.confirmationPageTitle")} – ${t("Metadata.title")}` };
}

/** The confirmation step. The reference comes from the URL, and the sponsorship from the storage of the browser tab. */
export default async function SponsorConfirmation({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { ref } = await searchParams;
  return (
    <Page className="sponsor-page">
      <SponsorConfirmationPage reference={typeof ref === "string" ? ref : ""} />
    </Page>
  );
}
