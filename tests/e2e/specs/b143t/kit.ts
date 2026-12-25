import { expect, type Locator, type Page } from "@playwright/test";

import { kitOf } from "../b139t/kit";
import { expectSeen } from "../b158t/seen";
import { texts, type Loc } from "../b19/login";

export type Size = "square" | "vertical";
export const sizes = ["square", "vertical"] as const;
export const milo = "milo-vaccines";

/** One image of the kit, found by the exact name of its button: the button, its note and its preview. */
export function imageOf(kit: Locator, size: Size, locale: Loc) {
  const name = texts[locale].ShareKit.image[size].download;
  const part = kit.locator(".share-image").filter({ has: kit.page().getByRole("button", { name, exact: true }) });
  return { button: part.getByRole("button"), note: part.getByRole("status"), preview: part.getByRole("img") };
}

/** Opens the kit of the card with one click, and waits for the two previews with their full size. */
export async function openImages(page: Page, heading: string, locale: Loc) {
  const kit = kitOf(page, heading);
  await kit.locator("summary").click();
  for (const [size, height] of [["square", 1080], ["vertical", 1920]] as const) {
    const { button, preview } = imageOf(kit, size, locale);
    await expect(button).toHaveCount(1);
    await expect(preview).toBeVisible();
    await expectSeen(preview);
    await expect(preview).toHaveJSProperty("naturalWidth", 1080);
    await expect(preview).toHaveJSProperty("naturalHeight", height);
  }
  return kit;
}

/** The note has this text, and the shelter sees it in the window. */
export async function expectNote(note: Locator, text: string) {
  await expect(note).toHaveText(text);
  await expectSeen(note);
  await expect(note).toBeInViewport();
}

/** The kit of the seed campaign of the demo shelter, open. */
export async function openDemo(page: Page, locale: Loc) {
  await page.goto(`/${locale}/shelters/demo`);
  return openImages(page, `card-${milo}`, locale);
}
