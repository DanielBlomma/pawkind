"use client";

import { useTranslations } from "next-intl";

import { Link, usePathname } from "../../i18n/navigation";
import { OtherLanguageLink } from "./OtherLanguageLink";

/** The footer pages, without the locale prefix. The label key is the same as the page name. */
const footerPages = [
  { key: "help", href: "/help" },
  { key: "settings", href: "/settings" },
] as const;

/** The footer links: Help, Settings and the other language. The current page has aria-current, as in MainNav. */
export function FooterNav() {
  const t = useTranslations();
  const pathname = usePathname();
  return (
    <nav aria-label={t("Footer.nav")}>
      <ul className="shell-footer-list">
        {footerPages.map(({ key, href }) => (
          <li key={key}>
            <Link href={href} className="shell-link" aria-current={pathname === href ? "page" : undefined}>
              {t(`Nav.${key}`)}
            </Link>
          </li>
        ))}
        <li>
          <OtherLanguageLink />
        </li>
      </ul>
    </nav>
  );
}
