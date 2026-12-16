import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";

import { NotFoundPage } from "../components/NotFoundPage";
import LocaleLayout from "./[locale]/layout";

// Each unknown address comes here. The locale is the locale of the path (the proxy gives it), else the default locale.

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: await getLocale() });
  return { title: `${t("NotFound.title")} – ${t("Metadata.title")}` };
}

/** The 404 page in the frame of the locale, so the html lang is the language of the text. */
export default async function NotFound() {
  const locale = await getLocale();
  return (
    <LocaleLayout params={Promise.resolve({ locale })}>
      <NotFoundPage />
    </LocaleLayout>
  );
}
