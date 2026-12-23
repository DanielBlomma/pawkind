import { expect, type Page } from "@playwright/test";

import { creamSectionTheme } from "../../../../packages/design-system/src/themes/creamSection";
import { defaultTheme } from "../../../../packages/design-system/src/themes/default";
import type { messages } from "../b44-tester/steps";

/** In the browser: the font and the colour of each visible heading of main, or of the Discover list title. */
export function headings(selector: string) {
  const visible = [...document.querySelectorAll(selector)].filter((element) => element.checkVisibility());
  return visible.map((element) => ({ font: getComputedStyle(element).fontFamily, color: getComputedStyle(element).color }));
}

/** The heading look of Discover in this locale, also when the API does not answer (the list title stays). */
export async function discoverHeading(page: Page, locale: string) {
  await page.goto(`/${locale}`);
  await expect(page.locator(".discover-list .list-title")).toBeVisible();
  const [title] = await page.evaluate(headings, ".discover-list .list-title");
  return title;
}

const rgb = (hex: string) => `rgb(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(", ")})`;
// The token colours of colourFaults (b78/colours.ts): the cream section in a pk-cream part (the Page), else the page.
export const allowed = { page: Object.values(defaultTheme).map(rgb), cream: Object.values(creamSectionTheme).map(rgb) };

type Texts = (typeof messages)["en"];

/** Each page with its error text when the API does not answer. */
export const cases = [
  { path: "", text: (t: Texts) => t.Browse.loadError },
  { path: "/sponsors", text: (t: Texts) => t.Browse.loadError },
  { path: "/campaigns/milo-vaccines", text: (t: Texts) => t.Campaign.loadErrorTitle },
  { path: "/shelters/demo", text: (t: Texts) => t.Shelter.donationsError },
];
