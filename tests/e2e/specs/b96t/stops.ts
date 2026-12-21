import type { Page } from "@playwright/test";

import { chip } from "../b7/steps";
import { type Locale, messages } from "../campaignText";

/** The expected Tab stops of main on Discover, in the reading order (B-96, 4 cards and See all). */
export function stops(page: Page, locale: Locale, cardNames: string[]) {
  const t = messages(locale);
  const main = page.getByRole("main");
  const link = (name: string) => main.getByRole("link", { name, exact: true });
  return [
    link(t.Discover.heroFind).first(),
    link(t.Discover.heroStory),
    link(t.Discover.readStory),
    link(t.Campaign.donate.replace("{animal}", "Milo")),
    ...["", "medical", "food", "sterilisation", "rescue"].map((cause) => chip(page, locale, cause)),
    ...cardNames.map(link),
    main.getByRole("button", { name: t.Browse.seeAll.replace("{count}", "8") }),
    link(t.Discover.sheltersLink),
    link(t.Discover.sponsorsLink),
    main.locator(".closing-action"),
  ];
}
