"use client";

import { useLocale, useTranslations } from "next-intl";

import { usePathname } from "../../i18n/navigation";
import { LanguageNav } from "./LanguageNav";
import { ShellLink } from "./ShellLink";

/** The pages of the main navigation, without the locale prefix. The label key is the same as the page name. */
const mainPages = [
  { key: "discover", href: "/" },
  { key: "shelters", href: "/shelters" },
  { key: "sponsors", href: "/sponsors" },
] as const;
/** For a logged-in donor (B-119). */
const donorPages = [...mainPages, { key: "myAnimals", href: "/my-animals" }] as const;

/**
 * The navigation of the artifact header: the pages, How it works, EN / BM and the Donate pill, in one wrapping row.
 * All links are always visible, so no menu button hides them. The current page has aria-current and no underline.
 */
export function MainNav({ donor }: { donor: boolean }) {
  const t = useTranslations();
  const locale = useLocale();
  const pathname = usePathname();
  return (
    <nav aria-label={t("Header.mainNav")} className="shell-nav">
      <ul className="shell-list">
        {(donor ? donorPages : mainPages).map(({ key, href }) => (
          <li key={key}>
            <ShellLink href={href} className="shell-link" aria-current={pathname === href ? "page" : undefined}>
              {t(`Nav.${key}`)}
            </ShellLink>
          </li>
        ))}
        <li>
          {/* Plain links to Discover, so the browser moves the focus to the section. */}
          <a href={`/${locale}#how`} className="shell-link">
            {t("Nav.how")}
          </a>
        </li>
        <li>
          <LanguageNav />
        </li>
        <li>
          {/* The link is the 44 px target; the span is the visible pill of the artifact (#2808). */}
          <a href={`/${locale}#campaigns`} className="shell-link shell-donate">
            <span className="shell-donate-pill">{t("Header.donate")}</span>
          </a>
        </li>
      </ul>
    </nav>
  );
}
