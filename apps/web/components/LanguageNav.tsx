"use client";

import { useLocale, useTranslations } from "next-intl";

import { getPathname, usePathname } from "../i18n/navigation";
import { routing } from "../i18n/routing";

/**
 * Each language shows in its own name, with its own lang attribute, so screen readers say it correctly.
 * Each link keeps the current page. Only the URL path sets the language, never the region of the user.
 * The links are plain links, so the browser loads a new page. A client-side change of the locale makes React
 * render <html> again without the data attributes of the accessibility settings.
 */
export function LanguageNav() {
  const t = useTranslations();
  const current = useLocale();
  const pathname = usePathname();
  return (
    <nav aria-label={t("Header.language")}>
      <ul className="shell-list">
        {routing.locales.map((locale) => (
          <li key={locale}>
            <a
              href={getPathname({ href: pathname, locale })}
              className="pk-link shell-link"
              lang={locale}
              hrefLang={locale}
              aria-current={locale === current ? "page" : undefined}
            >
              {t(`Languages.${locale}`)}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
