import { expect, type Page } from "@playwright/test";

import { locales, texts, type Loc } from "../b12t";
import { proof } from "../b12t-proof";
import { test } from "../consoleErrors";
import { readDemo } from "../demoStore";
import { editor, toStep3 } from "./editor";
import { typeEachPart } from "./typing";

/** The typed text shows with no request, no new page and no save. */
async function typesLive(page: Page, locale: Loc) {
  const before = JSON.stringify(await readDemo(page));
  const url = page.url();
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await typeEachPart(page, locale);
  expect([page.url(), requests]).toEqual([url, []]);
  expect(JSON.stringify(await readDemo(page))).toBe(before);
}

for (const width of [1280, 390]) {
  for (const locale of locales) {
    // B-180 criterion 1, with the preview next to the form on a wide screen and under it on a phone.
    test(`${locale} ${width}: K1 the preview updates while the shelter types, in step 3 and in the saved draft`, async ({ page }) => {
      const { t, main, preview, field, title, button } = editor(page, locale);
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}/shelters/new`);
      await toStep3(page, locale);
      await typesLive(page, locale);
      const [form, shown] = [(await main.locator("form").boundingBox())!, (await preview.boundingBox())!];
      if (width === 1280) expect([shown.x >= form.x + form.width, shown.y < form.y + form.height]).toEqual([true, true]);
      else expect(shown.y).toBeGreaterThanOrEqual(form.y + form.height);
      await proof(page, locale === "en" ? "k1" : "k1-ms", [width]);

      await button(t.NewCampaign.save).click();
      await expect(page).toHaveURL(`/${locale}/shelters/demo`);
      await main.getByRole("link", { name: texts[locale].DraftEditor.editLink }).click();
      await expect(title).toHaveText(await field("title").inputValue());
      await expect(field("story")).toHaveValue(/Luna/);
      await typesLive(page, locale);
      expect((await readDemo(page)).campaigns).toHaveLength(1);
    });
  }
}
