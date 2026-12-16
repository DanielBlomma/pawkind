"use client";

import { useTranslations } from "next-intl";

import { Link, usePathname } from "../i18n/navigation";

/** The paths of the main navigation, without the locale prefix. The label key is the same as the page name. */
export const mainPages = [
  { key: "discover", href: "/" },
  { key: "shelters", href: "/shelters" },
  { key: "sponsors", href: "/sponsors" },
  { key: "settings", href: "/settings" },
  { key: "help", href: "/help" },
] as const;

/** All links are always visible. They wrap on a narrow screen, so no menu button hides them. */
export function MainNav() {
  const t = useTranslations();
  const pathname = usePathname();
  return (
    <nav aria-label={t("Header.mainNav")} className="shell-nav">
      <ul className="shell-list">
        {mainPages.map(({ key, href }) => (
          <li key={key}>
            <Link
              href={href}
              className="pk-link shell-link"
              aria-current={pathname === href ? "page" : undefined}
            >
              {t(`Nav.${key}`)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
