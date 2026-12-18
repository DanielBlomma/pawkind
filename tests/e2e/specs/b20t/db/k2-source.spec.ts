import { expect } from "@playwright/test";

import { proof } from "../../b12t-proof";
import { test } from "../../consoleErrors";
import { changeMiloInDatabase, seedAgain } from "../db";

// K2: the pages read the database of the API, not the fixture. Project "db" runs this file alone, after the others.
const names = { en: "Vaccines for Milo at the Café", ms: "Vaksin untuk Milo di Kafé" };

test.describe.configure({ mode: "serial" });
test.beforeAll(seedAgain);
test.afterAll(seedAgain);

for (const locale of ["en", "ms"] as const) {
  test(`/${locale} shows a value that changed in the database`, async ({ page }) => {
    changeMiloInDatabase(names.en, names.ms);
    await page.goto(`/${locale}`);
    const first = page.locator(".browse-list > li").first();
    await expect(first.getByRole("heading", { level: 2 })).toHaveText(names[locale]);
    await expect(first).toContainText("RM 345");

    // "cafe" and "kafe" without the accent find the new name.
    await page.getByRole("searchbox").fill(locale === "en" ? "CAFE" : "kafe");
    await expect(page.locator(".browse-list .browse-link")).toHaveText([names[locale]]);
    await proof(page, `k2-db-${locale}`);

    await page.goto(`/${locale}/campaigns/milo-vaccines`);
    await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toHaveText(names[locale]);
    await expect(page).toHaveTitle(new RegExp(`^${names[locale]} – `));
    await expect(page.getByRole("main")).toContainText("RM 345");
    await proof(page, `k2-db-detail-${locale}`);
  });
}
