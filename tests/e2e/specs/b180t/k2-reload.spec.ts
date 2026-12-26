import { expect } from "@playwright/test";

import { locales } from "../b12t";
import { expectSaved } from "../b180/saved";
import { test } from "../consoleErrors";
import { readDemo } from "../demoStore";
import { typeForGroup } from "./k2";

/** K2 and K3: the accepted text stays when the reload comes just after the push, before its save. */
for (const locale of locales) {
  test(`${locale}: K2 a reload just after the push keeps the accepted text`, async ({ page }) => {
    const { field, use, group } = await typeForGroup(page, locale);
    await use.click();
    await page.reload();
    await expect(field("story")).toHaveValue(group[0]);
    await expectSaved(page, locale);
    expect((await readDemo(page)).campaigns).toMatchObject([{ parts: { story: group[0] } }]);
  });
}
