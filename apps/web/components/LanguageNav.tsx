import { Link } from "@pawkind/design-system";
import { useLocale, useTranslations } from "next-intl";

import { routing } from "../i18n/routing";

/** Each language shows in its own name, with its own lang attribute, so screen readers say it correctly. */
export function LanguageNav() {
  const t = useTranslations();
  const current = useLocale();
  return (
    <nav aria-label={t("Header.language")}>
      <ul className="demo-languages">
        {routing.locales.map((locale) => (
          <li key={locale}>
            <Link
              href={`/${locale}`}
              lang={locale}
              hrefLang={locale}
              aria-current={locale === current ? "page" : undefined}
            >
              {t(`Languages.${locale}`)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
