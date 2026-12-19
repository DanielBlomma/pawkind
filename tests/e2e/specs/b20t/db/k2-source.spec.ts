import { expect } from "@playwright/test";

import { proof } from "../../b12t-proof";
import { chip } from "../../b7/steps";
import { test } from "../../consoleErrors";
import { changeMiloInDatabase, seedAgain } from "../db";

// K2: the pages read the database of the API, not the fixture. Project "donations" runs one test at a time.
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

    // The chip asks the API again, and the answer has the new name.
    await chip(page, locale, "medical").click();
    await expect(page.locator(".browse-list .browse-link").first()).toHaveText(names[locale]);
    await expect(page.locator(".browse-list > li")).toHaveCount(3);
    await proof(page, `k2-db-${locale}`);

    await page.goto(`/${locale}/campaigns/milo-vaccines`);
    await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toHaveText(names[locale]);
    await expect(page).toHaveTitle(new RegExp(`^${names[locale]} – `));
    await expect(page.getByRole("main")).toContainText("RM 345");
    await proof(page, `k2-db-detail-${locale}`);
  });
}
