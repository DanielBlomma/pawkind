import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { Link } from "../i18n/navigation";
import { LanguageNav } from "./LanguageNav";
import { MainNav } from "./MainNav";
import { SiteFooter } from "./SiteFooter";
import { ThemeSelect } from "./ThemeSelect";

/** The frame of each page: skip link, dark header with the navigation, main landmark and footer. */
export function AppShell({ children }: { children: ReactNode }) {
  const t = useTranslations();
  const locale = useLocale();
  return (
    <>
      <a href="#main-content" className="pk-link shell-skip-link">
        {t("Header.skipLink")}
      </a>
      <header className="shell-header pk-dark">
        <div className="shell-bar">
          <Link href="/" className="pk-link shell-link shell-brand">
            {t("Header.brand")}
          </Link>
          <LanguageNav />
          <ThemeSelect />
        </div>
        <MainNav />
        {/* The Donate button opens the campaign list on Discover. A plain link, so the focus moves to the list. */}
        <a href={`/${locale}#campaigns`} className="pk-button pk-button--primary shell-donate">
          {t("Header.donate")}
        </a>
      </header>
      {/* tabIndex -1: the skip link moves the focus here, so the next Tab goes into the page content. */}
      <main id="main-content" tabIndex={-1} className="shell-main">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
