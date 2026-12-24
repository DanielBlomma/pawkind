import type { Page } from "@playwright/test";

/**
 * The console errors without the one 404 of the photo before the upload: the e2e reset removes the photo files of an
 * earlier run (specs/donate/reset.ts), and the database keeps the address. All other errors stay.
 */
export const withoutOldPhoto = (errors: string[], before: string | null) =>
  errors.filter((e) => !(before && e.includes("status of 404 ") && e.endsWith(`/photos/${before.split("/").pop()}`)));

/** A picture of the page from the top to the end of the hero: the shelter photo and its status line. */
export async function heroShot(page: Page, name: string) {
  await page.evaluate(() => window.scrollTo(0, 0));
  const box = await page.locator("section.shelter-hero").boundingBox();
  const { width } = page.viewportSize() ?? { width: 0 };
  const clip = { x: 0, y: 0, width, height: (box?.y ?? 0) + (box?.height ?? 0) };
  await page.screenshot({ path: `../../.orkestern/bevis/${name}-${width}.png`, fullPage: true, clip });
}
