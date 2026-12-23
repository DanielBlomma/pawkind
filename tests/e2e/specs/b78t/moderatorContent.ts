import type { Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";

/** The content of the page for a moderator: the queue items, or the audit lines or "No decisions yet.". */
export function content(page: Page, locale: Loc, path: string) {
  if (path === "/moderation") return page.locator("li.moderation-item button").first();
  const empty = page.getByText(texts[locale].Moderation.historyEmpty, { exact: true });
  return page.locator("ol.moderation-history > li").first().or(empty);
}
