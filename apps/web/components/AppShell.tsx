import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { ScrollTop } from "./shell/ScrollTop";
import { SiteFooter } from "./shell/SiteFooter";
import { SiteHeader } from "./shell/SiteHeader";

/** The frame of each page: skip link, the artifact header, the main landmark and the artifact footer. */
export function AppShell({ children, donor = false }: { children: ReactNode; donor?: boolean }) {
  const t = useTranslations();
  return (
    <>
      <a href="#main-content" className="pk-link shell-skip-link">
        {t("Header.skipLink")}
      </a>
      <SiteHeader donor={donor} />
      {/* tabIndex -1: the skip link moves the focus here, so the next Tab goes into the page content. */}
      <main id="main-content" tabIndex={-1} className="shell-main">
        {children}
      </main>
      <SiteFooter />
      <ScrollTop />
    </>
  );
}
