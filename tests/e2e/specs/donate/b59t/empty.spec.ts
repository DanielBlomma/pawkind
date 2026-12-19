import { execFileSync } from "node:child_process";

import { expect } from "@playwright/test";

import { proof } from "../../b12t-proof";
import { seedAgain } from "../../b20t/db";
import { allIds, cards, chip, expectList } from "../../b7/steps";
import { messages } from "../../campaignText";
import { test } from "../../consoleErrors";

// K2 edge case (B-59): a type of help with no published campaign gives a clear message. Project "donations".
const api = new URL("../../../../../services/api", import.meta.url).pathname;
const hideRescue = `
import os
from sqlalchemy import create_engine, text
with create_engine(os.environ["DATABASE_URL"]).begin() as c:
    c.execute(text("UPDATE campaigns SET status = 'draft' WHERE slug = 'lucky-rescue'"))
`;

test.describe.configure({ mode: "serial" });
test.beforeAll(() => execFileSync("uv", ["run", "python", "-c", hideRescue], { cwd: api, stdio: "pipe" }));
test.afterAll(seedAgain);

for (const locale of ["en", "ms"] as const) {
  test(`K2 /${locale} the chip Rescue with no open campaign shows a clear message`, async ({ page }) => {
    const text = messages(locale);
    await page.goto(`/${locale}`);
    await expectList(page, locale, allIds.filter((id) => id !== "lucky-rescue"));
    await chip(page, locale, "rescue").click();
    await expectList(page, locale, []);
    await expect(page.getByRole("main").getByText(text.Browse.noResults)).toBeVisible();
    if (locale === "en") await proof(page, "k2-empty");
    await chip(page, locale, "").click();
    await expect(cards(page)).toHaveCount(allIds.length - 1);
    await expect(page.getByRole("main").getByText(text.Browse.noResults)).toHaveCount(0);
  });
}
