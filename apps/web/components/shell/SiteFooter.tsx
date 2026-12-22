import { useTranslations } from "next-intl";

import { FooterNav } from "./FooterNav";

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
        <FooterNav />
      </div>
    </footer>
  );
}
