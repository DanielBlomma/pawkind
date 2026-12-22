"use client";

import { useLocale, useTranslations } from "next-intl";

import { routing } from "../../i18n/routing";
import { useLanguageHref } from "./useLanguageHref";
import { WithQuery } from "./WithQuery";

/**
 * "EN / BM" of the artifact header. Each link shows the short code and has the full name for screen readers
 * ("BM Bahasa Melayu"), with its own lang attribute. The "/" between the links is CSS, not text.
 */
export function LanguageNav() {
  const t = useTranslations();
  const current = useLocale();
  const href = useLanguageHref();
  return (
    <nav aria-label={t("Header.language")} className="shell-language">
      <WithQuery>
        {(query) => (
          <ul className="shell-language-list">
            {routing.locales.map((locale) => (
              <li key={locale}>
                <a
                  href={href(locale, query)}
                  className="shell-link"
                  lang={locale}
                  hrefLang={locale}
                  aria-current={locale === current ? "page" : undefined}
                >
                  {t(`LanguagesShort.${locale}`)} <span className="pk-visually-hidden">{t(`Languages.${locale}`)}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </WithQuery>
    </nav>
  );
}
