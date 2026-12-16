import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { Link } from "../i18n/navigation";
import { LanguageNav } from "./LanguageNav";
import { MainNav } from "./MainNav";
import { ThemeSelect } from "./ThemeSelect";

/** The frame of each page: skip link, header with the navigation, main landmark and footer. */
export function AppShell({ children }: { children: ReactNode }) {
  const t = useTranslations();
  return (
    <>
      <a href="#main-content" className="pk-link shell-skip-link">
        {t("Header.skipLink")}
      </a>
      <header className="shell-header">
        <div className="shell-bar">
          <Link href="/" className="pk-link shell-link shell-brand">
            {t("Header.brand")}
          </Link>
          <LanguageNav />
          <ThemeSelect />
        </div>
        <MainNav />
      </header>
      {/* tabIndex -1: the skip link moves the focus here, so the next Tab goes into the page content. */}
      <main id="main-content" tabIndex={-1} className="shell-main">
        {children}
      </main>
      <footer className="shell-footer">
        <p>{t("Footer.text")}</p>
      </footer>
    </>
  );
}
