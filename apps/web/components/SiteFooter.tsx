import { useTranslations } from "next-intl";

import { Link } from "../i18n/navigation";

/**
 * The footer of each page. The header has the language links, so the footer does not repeat them: a second link with
 * the same name gives two controls with one name.
 */
export function SiteFooter() {
  const t = useTranslations();
  return (
    <footer className="shell-footer pk-dark">
      <p>{t("Footer.copyright")}</p>
      <p>{t("Footer.text")}</p>
      <nav aria-label={t("Footer.nav")}>
        <ul className="shell-list">
          <li>
            <Link href="/help" className="pk-link shell-link">
              {t("Nav.help")}
            </Link>
          </li>
          <li>
            <Link href="/settings" className="pk-link shell-link">
              {t("Nav.settings")}
            </Link>
          </li>
        </ul>
      </nav>
    </footer>
  );
}
