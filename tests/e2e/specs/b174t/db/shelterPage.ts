import path from "node:path";

import { expect, type Page } from "@playwright/test";

export const sizes = [
  [1280, 800],
  [390, 844],
] as const;

/** Opens a page of the shelter at a width. Gives each answer with a status of 400 or more, also of a CSS image. */
export async function openAt(page: Page, url: string, width: number, height: number) {
  const failed: string[] = [];
  const listen = (answer: { status: () => number; url: () => string }) => {
    if (answer.status() >= 400) failed.push(`${answer.status()} ${answer.url()}`);
  };
  page.on("response", listen);
  await page.setViewportSize({ width, height });
  await page.goto(url);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForLoadState("networkidle");
  page.off("response", listen);
  return failed;
}

/** The hero shows the photo of this URL: it is visible, has a size, and its background image decodes. */
export async function expectHeroPhoto(page: Page, photo: string) {
  const hero = page.getByRole("main").locator(".shelter-hero-photo");
  const shown = await hero.evaluate((el) => {
    const box = el.getBoundingClientRect();
    return el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && box.width > 0 && box.height > 0;
  });
  expect(shown, "the hero photo is visible").toBe(true);
  await expect(hero).toHaveCSS("background-image", `url("${new URL(photo, page.url()).href}")`);
  const width = await hero.evaluate(async (el) => {
    const image = new Image();
    image.src = getComputedStyle(el).backgroundImage.slice(5, -2);
    await image.decode();
    return image.naturalWidth;
  });
  expect(width, "the photo file decodes").toBeGreaterThan(0);
}

/** A picture of the page for the proof, only when BEVIS_DIR is set. */
export async function picture(page: Page, name: string) {
  const dir = process.env.BEVIS_DIR;
  if (dir) await page.screenshot({ path: path.join(dir, `${name}.png`) });
}
