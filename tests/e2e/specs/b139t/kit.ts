import { expect, type Locator, type Page } from "@playwright/test";

import { texts } from "../b139/kit";

export { fill, texts } from "../b139/kit";
export type Loc = "en" | "ms";

/** The card of a campaign on a shelter dashboard, by the id of its heading (card-ID or own-campaign-ID). */
export const cardOf = (page: Page, heading: string) => page.locator("li.shelter-card", { has: page.locator(`[id="${heading}"]`) });
export const kitOf = (page: Page, heading: string) => cardOf(page, heading).locator("details.share-kit");
export const postsOf = (kit: Locator) => kit.locator(".share-kit-post");

/** Opens the kit with one mouse click on its summary, and waits for the 6 posts. */
export async function openKit(kit: Locator) {
  await kit.locator("summary").click();
  await expect(postsOf(kit)).toHaveCount(6, { timeout: 25_000 });
}

/** The group heading, network name and lang of the 6 posts when the language of the shelter is first. */
export function order(page: Loc, first: Loc) {
  const second: Loc = first === "en" ? "ms" : "en";
  const names = ["Facebook", "Instagram", "TikTok"];
  const group = (lang: Loc) => names.map((network) => ({ group: texts[page].ShareKit.language[lang], network, lang }));
  return [...group(first), ...group(second)];
}

/** The campaign link of a post with the source tag of its network. */
export const linkTo = (baseURL: string | undefined, slug: string) => (locale: Loc, network: string) =>
  `${baseURL}/${locale}/campaigns/${slug}?src=${network}`;
