import { expect, type Page } from "@playwright/test";

import type { ThemeName } from "../../../../packages/design-system/src/index";
import { locales } from "../b75/shelter";
import { selectTheme, themeNames, widths } from "../theme/themeSteps";
import type { Colours } from "./filled";
import { drawn } from "./picture";

/** The drawn colours of the bar on the dark card. The track is rgba(245, 239, 227, 0.12) of the design on #0F3326. */
export const colours: Record<ThemeName, Colours> = {
  default: { card: "#0F3326", track: "#2B493D", fill: "#E3A93B" },
  "high-contrast": { card: "#FFFFFF", track: "#E0E0E0", fill: "#000000" },
};

export const views = locales.flatMap((locale) => widths.map((width) => ({ locale, width })));
export const themedViews = themeNames.flatMap((theme) => views.map((view) => ({ ...view, theme })));
type View = (typeof themedViews)[number];

/** The public shelter page of Paws Haven KL. */
export async function openShelter(page: Page, { locale, width, theme }: View) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(`/${locale}/shelter/paws-haven-kl`);
  await selectTheme(page, theme);
}

export const cardOf = (page: Page, id: string) => page.locator(`#campaigns .browse-card[data-campaign="${id}"]`);

/** The picture of the bar of a card, when the user sees the bar and the percent text of this ratio. */
export async function barOf(page: Page, id: string, ratio: number) {
  const card = cardOf(page, id);
  await expect(card.locator(".card-percent")).toHaveText(`${Math.round(ratio * 100)}%`);
  const bar = card.locator(".card-bar");
  expect(await bar.evaluate((element) => element.checkVisibility({ opacityProperty: true, visibilityProperty: true }))).toBe(true);
  return drawn(page, bar);
}
