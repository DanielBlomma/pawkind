import { expect } from "@playwright/test";

import { fill } from "../b12-new-helpers";
import { locales } from "../b12t";
import { expectSaved, saveStatus } from "../b180/saved";
import { test } from "../consoleErrors";
import { readDemo } from "../demoStore";
import { openDemo } from "./draft";
import { words } from "./words";

for (const locale of locales) {
  test(`${locale}: K3 an empty part: Not saved yet, and a reload keeps the other new text`, async ({ page }) => {
    const { t, field } = await openDemo(page, locale);
    const { title, story } = words[locale];
    await field("story").fill("");
    await field("title").fill(title);
    await expect(saveStatus(page)).toHaveText(fill(t.DraftEditor.saveStatus.invalid.replace(", number", ""), { max: "1,000" }));
    await page.reload();
    await expect(field("title")).toHaveValue(title);
    await expect(field("story")).toHaveValue("");
    await field("story").fill(story);
    await expectSaved(page, locale);
    expect((await readDemo(page)).campaigns).toMatchObject([{ parts: { title, story } }]);
  });
}
