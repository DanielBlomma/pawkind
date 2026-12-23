import path from "node:path";

import { expect, type Page } from "@playwright/test";

// The B-130 helpers: the Discover list title by its exact name, its size, and the real Larger text checkbox.
export const locales = ["en", "ms"] as const;
export type Locale = (typeof locales)[number];

const titles = { en: "Find an animal to help", ms: "Cari haiwan untuk dibantu" };
const larger = { en: "Larger text", ms: "Teks lebih besar" };

export function title(page: Page, locale: Locale) {
  return page.getByRole("heading", { level: 2, name: titles[locale], exact: true });
}

/** The computed font size of the title and of the root, and the rendered height of the title. */
export async function size(page: Page, locale: Locale) {
  const heading = title(page, locale);
  await expect(heading).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return heading.evaluate((element) => ({
    font: getComputedStyle(element).fontSize,
    root: getComputedStyle(document.documentElement).fontSize,
    height: element.getBoundingClientRect().height,
  }));
}

/** The user turns Larger text on or off on the settings page, then opens Discover. */
export async function setLarger(page: Page, locale: Locale, on: boolean) {
  await page.goto(`/${locale}/settings`);
  const box = page.getByRole("checkbox", { name: larger[locale], exact: true });
  await box.setChecked(on);
  await expect(box).toBeChecked({ checked: on });
  await page.goto(`/${locale}`);
}

/** A proof picture of the title in .orkestern/bevis (BEVIS_DIR), only when BEVIS_DIR is set. */
export async function shot(page: Page, locale: Locale, name: string) {
  const dir = process.env.BEVIS_DIR;
  if (!dir) return;
  await title(page, locale).evaluate((element) => element.scrollIntoView({ block: "center" }));
  await page.screenshot({ path: path.join(dir, `${name}.png`) });
}
