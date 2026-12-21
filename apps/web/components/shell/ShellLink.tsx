"use client";

import type { ComponentProps } from "react";

import { Link, usePathname } from "../../i18n/navigation";

/** The page that a shell link opens now. ScrollTop moves that page to the top when it shows. */
export const opening: { path: string | null } = { path: null };

/**
 * A page link of the header or the footer. The new page opens at the top, as after a full load (B-98): Next.js keeps
 * the scroll position when the new page is in the viewport, and that cuts the header. Back and forward do not change.
 */
export function ShellLink({ href, ...props }: ComponentProps<typeof Link> & { href: string }) {
  const pathname = usePathname();
  const onNavigate = () => {
    opening.path = href === pathname ? null : href;
  };
  return <Link {...props} href={href} scroll={false} onNavigate={onNavigate} />;
}
