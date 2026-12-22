"use client";

import { useLocale } from "next-intl";
import type { ComponentProps } from "react";

import { Link, usePathname } from "../../i18n/navigation";
import { pageStart } from "./pageStart";

/** The page that a shell link opens now. ScrollTop moves that page to the top when it shows. */
export const opening: { path: string | null } = { path: null };

/**
 * A page link of the header or the footer. The new page opens at the top, as after a full load (B-98): Next.js keeps
 * the scroll position when the new page is in the viewport, and that cuts the header. Back and forward do not change.
 */
export function ShellLink({ href, ...props }: ComponentProps<typeof Link> & { href: string }) {
  const pathname = usePathname();
  const locale = useLocale();
  const onNavigate = (event: { preventDefault: () => void }) => {
    opening.path = href === pathname ? null : href;
    if (opening.path) return;
    // The same page: a link that removes a query or a fragment loads the page again, else the user goes to the page start.
    if (location.search || location.hash) {
      event.preventDefault();
      // A full load on purpose: Next.js keeps the scroll of the same page.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      location.assign(`/${locale}${href === "/" ? "" : href}`);
    } else pageStart();
  };
  return <Link {...props} href={href} scroll={false} onNavigate={onNavigate} />;
}
