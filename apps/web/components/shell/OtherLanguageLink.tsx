"use client";

import { useLocale, useTranslations } from "next-intl";

import { routing } from "../../i18n/routing";
import { useLanguageHref } from "./useLanguageHref";
import { WithQuery } from "./WithQuery";

/** The footer link to the same page in the other language, with the full name of that language (artifact). */
export function OtherLanguageLink() {
  const t = useTranslations("Languages");
  const current = useLocale();
  const other = routing.locales.find((locale) => locale !== current) ?? routing.defaultLocale;
  const href = useLanguageHref();
  return (
    <WithQuery>
      {(query) => (
        <a href={href(other, query)} className="shell-link" lang={other} hrefLang={other}>
          {t(other)}
        </a>
      )}
    </WithQuery>
  );
}
