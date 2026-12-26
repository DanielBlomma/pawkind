import { expect } from "@playwright/test";

import { locales, texts } from "../b12t";
import { editor } from "../b180/editor";
import { expectSaved } from "../b180/saved";
import { panelOf, stories } from "../b180/suggestions";
import { test } from "../consoleErrors";
import { openDemo } from "./draft";
import { expectHeard, recordLive } from "./said";
import { words } from "./words";

for (const text of locales) {
  for (const locale of locales) {
    // K5: a draft with a text in en or ms, on a page in en or ms.
    test(`${text} text on the ${locale} page: K5 the live regions get each status and each new group one time`, async ({ page }) => {
      await (await openDemo(page, text)).field("title").fill(words[text].title);
      await expectSaved(page, text);
      await page.goto(page.url().replace(`/${text}/`, `/${locale}/`));
      const { field, main } = editor(page, locale);
      const { saving, saved } = texts[locale].DraftEditor.saveStatus;
      const { announce } = texts[locale].TextSuggestions;
      const [warm, standard] = stories(text);
      const live = main.locator('.text-suggestions [aria-live="polite"][aria-atomic="true"]');
      await expect(live).toHaveText(`${announce} ${warm}`);
      await recordLive(page);
      await field("story").fill(words[text].story);
      await expectHeard(page, { status: [saving, saved], panel: [`${announce} ${warm} ${standard}`] });
      // A screen reader gets the text: it is in the accessibility tree, and in its own language.
      expect(await live.ariaSnapshot()).toContain(`${warm} ${standard}`);
      await expect(live.getByText(warm)).toHaveJSProperty("lang", text === locale ? "" : text);

      await panelOf(page, locale).use.click();
      const group = [`${announce} ${warm} ${standard}`, `${announce} ${standard}`];
      await expectHeard(page, { status: [saving, saved, saving, saved], panel: group });
    });
  }
}
