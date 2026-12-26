import { expect, type Page } from "@playwright/test";

import { tablePhoto } from "../b122t/see";
import { locales, stepText } from "../b12t";
import { next } from "../b144t/form";
import { shots, writeShots } from "../b144t/shots";
import { test } from "../consoleErrors";
import { expectPhotoAndTips, openForm } from "./parts";

/** All data in the two stores of the browser. A saved campaign changes it. */
const stores = (page: Page) => page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]));

/** The requests that can save data. The type suggestion of B-144 saves nothing. */
function saves(page: Page) {
  const list: string[] = [];
  page.on("request", (request) => {
    const read = request.method() === "GET" || request.url().endsWith("/api/species/suggestion");
    if (!read) list.push(`${request.method()} ${request.url()}`);
  });
  return list;
}

for (const locale of locales) {
  test(`${locale}: K1 the photo and the tips show in step 1 with no save, and again after Back`, async ({ page }) => {
    const parts = await openForm(page, locale);
    const { f, s } = parts;
    const [sent, before] = [saves(page), await stores(page)];
    await s.input.setInputFiles(tablePhoto("p5-cage.jpg"));
    await expectPhotoAndTips(parts, "p5-cage.jpg");
    await expect(s.main.locator("h1")).toContainText(stepText(locale, 1));
    await expect(page).toHaveURL(`/${locale}/shelters/new`);
    const pictures = await shots(s, s.tips);
    expect([sent, await stores(page)]).toEqual([[], before]);
    await next(f, 2);
    await s.main.getByRole("button", { name: f.t.back, exact: true }).click();
    await expect(s.main.locator("h1")).toContainText(stepText(locale, 1));
    await expectPhotoAndTips(parts, "p5-cage.jpg");
    expect(sent).toEqual([]);
    writeShots(locale === "en" ? "k1" : "k1-ms", pictures);
  });
}
