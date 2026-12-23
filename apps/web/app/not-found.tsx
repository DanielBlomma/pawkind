import type { Metadata } from "next";
import { Page } from "@pawkind/design-system";
import { getLocale, getTranslations } from "next-intl/server";
import { headers } from "next/headers";

import { CampaignNotFound } from "../components/CampaignNotFound";
import { NotFoundPage } from "../components/NotFoundPage";
import { campaignNotFoundHeader } from "../lib/not-found";
import LocaleLayout from "./[locale]/layout";

// Each unknown address comes here. The locale is the locale of the path (the proxy gives it), else the default locale.
// An unknown campaign id also comes here (see lib/not-found.ts), with the campaign text.

async function isUnknownCampaign() {
  return (await headers()).get(campaignNotFoundHeader) === "1";
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: await getLocale() });
  const title = (await isUnknownCampaign())
    ? t("Campaign.notFoundTitle")
    : t("NotFound.title");
  return { title: `${title} – ${t("Metadata.title")}` };
}

/** The 404 page in the frame of the locale, so the html lang is the language of the text. */
export default async function NotFound() {
  const locale = await getLocale();
  return (
    <LocaleLayout params={Promise.resolve({ locale })}>
      <Page className="info-page">{(await isUnknownCampaign()) ? <CampaignNotFound /> : <NotFoundPage />}</Page>
    </LocaleLayout>
  );
}
