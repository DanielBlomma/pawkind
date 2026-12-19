import { expect, test } from "@playwright/test";

import { locales, noConsoleErrors, texts } from "./b12t";
import { field } from "./b13t";
import { openLongDraft } from "./b13t-long-seed";

// K2 limits: a care need of 1,000 characters (a tab draft from before the B-22 limit) gives a title and a need above
// 1,000 characters.
// The preview refuses both. After the shelter makes both shorter, the preview and publish work.
for (const locale of locales) {
  test(`${locale}: K2 a draft part above 1,000 characters gives an error until the shelter edits it`, async ({ page }) => {
    const [t, main] = [texts[locale].DraftEditor, page.getByRole("main")];
    const done = noConsoleErrors(page);
    await openLongDraft(page, locale);
    await main.getByRole("button", { name: t.preview }).click();
    const summary = main.getByRole("alert");
    await expect(main.locator(":focus").getByRole("alert")).toBeVisible();
    const tooLong = (part: "title" | "need") => t.errors.tooLong[part].replace("{max, number}", "1,000");
    await expect(summary.getByRole("link")).toHaveText([tooLong("title"), tooLong("need")]);
    await expect(main.getByRole("article")).toHaveCount(0);
    await field(page, locale, "title").fill("Help Luna");
    await field(page, locale, "need").fill("Eye surgery");
    await main.getByRole("button", { name: t.preview }).click();
    await expect(main.getByRole("article").getByRole("heading", { level: 2 })).toHaveText("Help Luna");
    await expect(main.getByRole("article")).toContainText("Eye surgery");
    await main.getByRole("button", { name: t.approve }).click();
    await expect(main.getByRole("listitem").filter({ hasText: "Help Luna" })).toContainText(texts[locale].Shelter.status.published);
    done();
  });
}
