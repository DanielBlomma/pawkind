import type { Page } from "@playwright/test";

import { chip } from "../b7/steps";
import { type Locale, messages } from "../campaignText";

/**
 * The expected Tab stops of main on Discover, in the reading order (B-96, 4 cards and See all), with the shelter count
 * of the hero and the map chapter of B-75 (each dot, each row, the link of the card).
 */
export function stops(page: Page, locale: Locale, cardNames: string[], map: { dots: number; rows: number }) {
  const t = messages(locale);
  const main = page.getByRole("main");
  const link = (name: string) => main.getByRole("link", { name, exact: true });
  return [
    link(t.Discover.heroFind).first(),
    link(t.Discover.heroStory),
    main.locator(".hero-shelters"),
    link(t.Discover.readStory),
    link(t.Campaign.donate.replace("{animal}", "Milo")),
    ...["", "medical", "food", "sterilisation", "rescue"].map((cause) => chip(page, locale, cause)),
    ...cardNames.map(link),
    main.getByRole("button", { name: t.Browse.seeAll.replace("{count}", "8") }),
    ...Array.from({ length: map.dots }, (_, i) => main.locator(".map-dot").nth(i)),
    ...Array.from({ length: map.rows }, (_, i) => main.locator(".map-row").nth(i)),
    main.locator(".map-card-link"),
    link(t.Discover.sheltersLink),
    link(t.Discover.sponsorsLink),
    main.locator(".closing-action"),
  ];
}
