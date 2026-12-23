import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { fetchShelterPage } from "./read";

/** The title of the shelter page: the name of the shelter and the app name. */
export async function shelterMetadata(params: Promise<{ locale: string; shelter: string }>): Promise<Metadata> {
  const { locale, shelter } = await params;
  const t = await getTranslations({ locale });
  const page = await fetchShelterPage(shelter);
  const name = typeof page === "object" && page !== null ? page.name : t("ShelterPage.loadErrorTitle");
  return { title: `${name} – ${t("Metadata.title")}` };
}
