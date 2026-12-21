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

/** The focus ring of the focused element: visible (an outline of 2 px or more, or a box shadow) and inside the page. */
export function ring() {
  const e = document.activeElement as HTMLElement;
  const style = getComputedStyle(e);
  const width = style.outlineStyle === "none" ? 0 : parseFloat(style.outlineWidth);
  const out = width + Math.max(0, parseFloat(style.outlineOffset) || 0);
  const box = e.getBoundingClientRect();
  const inside = box.left - out >= 0 && box.right + out <= document.documentElement.clientWidth;
  return { visible: width >= 2 || style.boxShadow !== "none", inside };
}
