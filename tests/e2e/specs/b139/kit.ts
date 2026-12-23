import { expect, type Locator, type Page } from "@playwright/test";

import en from "../../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../../apps/web/messages/ms.json" with { type: "json" };

/** B-139 T3: the Share kit of the seed campaign milo-vaccines on the demo shelter dashboard. */
export const texts = { en, ms };
export const locales = ["en", "ms"] as const;
export type Locale = (typeof locales)[number];
export const campaignId = "milo-vaccines";

/** A message with its values, for example fill("Copy the {network} post", { network: "TikTok" }). */
export const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, key: string) => values[key]);

export const card = (page: Page) => page.locator("li.shelter-card", { has: page.locator(`#card-${campaignId}`) });
export const posts = (page: Page) => card(page).locator(".share-kit-post");
/** The live region of the copy of each post: right below its Copy button. */
export const copyNotes = (page: Page) => card(page).locator(".share-kit-note");

/** Opens the dashboard and the kit with the keyboard (also before hydration), and waits for the 6 posts. */
export async function openKit(page: Page, locale: Locale) {
  await page.goto(`/${locale}/shelters/demo`);
  await card(page).locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(posts(page)).toHaveCount(6, { timeout: 20_000 });
}

/** The network name, the language and the text of each post, in the sequence of the page. */
export const postParts = (list: Locator) =>
  list.evaluateAll((items) =>
    items.map((item) => {
      const text = item.querySelector(".share-kit-text")!;
      return { network: item.querySelector("h5")!.textContent!, lang: text.getAttribute("lang")!, text: text.textContent! };
    }),
  );
