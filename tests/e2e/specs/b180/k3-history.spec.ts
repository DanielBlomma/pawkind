import { expect } from "@playwright/test";

import { locales } from "../b12t";
import { test } from "../consoleErrors";
import { readDemo } from "../demoStore";
import { editor, toStep3 } from "./editor";
import { leaveSaved } from "./saved";

/** B-180: the draft of step 3 has its own address, so the history and the language link open it, not an empty form. */
for (const locale of locales) {
  test(`${locale}: Back of the browser and the language link open the draft of step 3`, async ({ page }) => {
    const { t, field } = editor(page, locale);
    await page.goto(`/${locale}/shelters/new`);
    await toStep3(page, locale);
    await field("title").fill("Luna 1");
    await leaveSaved(page, locale);
    await expect(page).toHaveURL(`/${locale}/shelters/demo`);
    await page.goBack();
    await expect(field("title")).toHaveValue("Luna 1");

    // The link goes away before the pause of the save ends.
    const other = locale === "en" ? "ms" : "en";
    await field("title").fill("Luna 2");
    await page.getByRole("banner").getByRole("link", { name: t.Languages[other] }).click();
    await expect(page).toHaveURL(new RegExp(`/${other}/shelters/drafts/`));
    await expect(editor(page, other).field("title")).toHaveValue("Luna 2");
    await expect.poll(async () => (await readDemo(page)).campaigns.map(({ parts }) => parts?.title)).toEqual(["Luna 2"]);
  });
}
