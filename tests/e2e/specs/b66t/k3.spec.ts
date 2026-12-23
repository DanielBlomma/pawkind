import { expect } from "@playwright/test";

import { locales, texts } from "../b19/login";
import { test } from "../consoleErrors";
import { approveAsFood } from "../b66/moderator";
import { expectOriginal } from "../b66/original";
import { fill } from "../b66/public";
import { expectCardLang } from "./cardLang";
import { sendWithoutStep } from "./send";
import { source, stubDraft, titleOf, type Marker } from "./stub";
import { onlyOriginal } from "./texts";
import { hiddenAfterEach } from "./hide";

const hide = hiddenAfterEach();

/** B-66 criterion 3 (#3242): no translation step. A model that fails and a reply with a new fact give one failure. */
const cases: [Marker, string][] = [["Stubfail", "failed"], ["Stubfact", "rejected"]];
for (const locale of locales) {
  for (const [marker, error] of cases) {
    test(`${locale} ${marker}: no translation step; the moderator sees the failure; donors see the original`, async ({ page, browser }) => {
      test.setTimeout(120_000);
      const t = texts[locale];
      const other = locale === "en" ? "ms" : "en";
      const title = titleOf(marker, locale);
      const id = hide(await stubDraft(page, locale, title));
      await sendWithoutStep(page, locale, id, error);
      onlyOriginal(id, locale);

      const failed = fill(t.Moderation.translation.failed, { language: t.Languages[other], original: t.Languages[locale] });
      const mod = await approveAsFood(browser, locale, title, async (item) => {
        await expect(item).toContainText(failed);
        await expect(item).not.toContainText("Penang");
      });
      expect(mod.errors()).toEqual([]);
      await expectOriginal(page, locale, id, title, locale === "en" && marker === "Stubfail");
      await page.goto(`/${other}/campaigns/${id}`);
      await expect(page.getByRole("main")).toContainText(source[locale].story);
      await expect(page.getByRole("main")).not.toContainText("Penang");
      await expectCardLang(page, other, id, locale);
    });
  }
}
