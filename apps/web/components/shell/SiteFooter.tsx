import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";
import { OtherLanguageLink } from "./OtherLanguageLink";

/**
 * The footer of each page, ported from the bottom row of the artifact footer: the copyright, the demo notice, and
 * the links to Help, Settings and the other language. The closing part of the artifact is on Discover only.
 */
export function SiteFooter() {
  const t = useTranslations();
  return (
    <footer className="shell-footer pk-dark">
      <div className="shell-footer-bar">
        <p>{t("Footer.copyright")}</p>
        <p>{t("Footer.text")}</p>
        <nav aria-label={t("Footer.nav")}>
          <ul className="shell-footer-list">
            <li>
              <Link href="/help" className="shell-link">
                {t("Nav.help")}
              </Link>
            </li>
            <li>
              <Link href="/settings" className="shell-link">
                {t("Nav.settings")}
              </Link>
            </li>
            <li>
              <OtherLanguageLink />
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
