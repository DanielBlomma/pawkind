import type { ReactNode } from "react";

/**
 * A page with the look of the Discover cream section (B-78, page.css): the cream surface over the full width, the page
 * spacing, and a column for the content. pk-cream gives the cream section tokens, also in the high-contrast theme.
 * className: the class of a page group, for the rules of that group only.
 */
export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={className ? `pk-cream pk-page ${className}` : "pk-cream pk-page"}>
      <div className="pk-page__body">{children}</div>
    </div>
  );
}
