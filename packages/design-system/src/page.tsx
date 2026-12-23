import type { ReactNode } from "react";

/**
 * A page with the look of the Discover cream section (B-78, page.css): the cream surface over the full width, the page
 * spacing, and a column for the content. pk-cream gives the cream section tokens, also in the high-contrast theme.
 */
export function Page({ children }: { children: ReactNode }) {
  return (
    <div className="pk-cream pk-page">
      <div className="pk-page__body">{children}</div>
    </div>
  );
}
