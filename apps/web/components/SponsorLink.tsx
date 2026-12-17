import type { ReactNode } from "react";

import { Link } from "../i18n/navigation";

/** A text link of the sponsor pages in its own paragraph. It is a touch target of 44 CSS px or more. */
export function SponsorLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <p>
      <Link href={href} className="pk-link campaign-text-link">
        {children}
      </Link>
    </p>
  );
}
