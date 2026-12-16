"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { getPathname, usePathname } from "../i18n/navigation";
import { routing } from "../i18n/routing";

/**
 * Each language shows in its own name, with its own lang attribute, so screen readers say it correctly.
 * Each link keeps the current page and its query (for example the amount of a donation).
 * Only the URL path sets the language, never the region of the user.
 * The links are plain links, so the browser loads a new page. A client-side change of the locale makes React
 * render <html> again without the data attributes of the accessibility settings.
 */
export function LanguageNav() {
  // useSearchParams needs a Suspense boundary on a static page. Until the query is known, the links keep only the path.
  return (
    <Suspense fallback={<LanguageLinks query="" />}>
      <LanguageLinksWithQuery />
    </Suspense>
  );
}

function LanguageLinksWithQuery() {
  const query = useSearchParams().toString();
  return <LanguageLinks query={query ? `?${query}` : ""} />;
}

function LanguageLinks({ query }: { query: string }) {
  const t = useTranslations();
  const current = useLocale();
  const pathname = usePathname();
  return (
    <nav aria-label={t("Header.language")}>
      <ul className="shell-list">
        {routing.locales.map((locale) => (
          <li key={locale}>
            <a
              href={getPathname({ href: pathname, locale }) + query}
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
