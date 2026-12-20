import { expect, type Page } from "@playwright/test";

import { chip, expectList } from "../b7/steps";
import type { Locale } from "../campaignText";
import { test } from "../consoleErrors";
import { labelGroups, labelText, locales, modelApp } from "./model";

// K4 (B-71): the model hides no campaign and moves no campaign down. On the app with the model and on the app with no
// model, Discover shows the campaigns of the API with no model, in its order and with its count, also after a chip.
const noModelApi = `http://127.0.0.1:${Number(process.env.E2E_PORT_BASE ?? 11000) + 1}`;

async function idsWithNoModel(locale: Locale, cause: string): Promise<string[]> {
  const answer = await fetch(`${noModelApi}/campaigns?locale=${locale}${cause ? `&cause=${cause}` : ""}`);
  return (await answer.json()).map((card: { id: string }) => card.id);
}

async function showList(page: Page, app: string, locale: Locale, cause: string, ids: string[]) {
  await page.goto(`${app}/${locale}`);
  await expect(chip(page, locale, cause)).toBeEnabled();
  await chip(page, locale, cause).click();
  await expect(chip(page, locale, cause)).toHaveAttribute("aria-pressed", "true");
  await expectList(page, locale, ids);
}

for (const locale of locales) {
  test(`K4 /${locale}: the same list, order and count with and without the model, also after a chip`, async ({ page }) => {
    const { labelled } = await labelGroups(locale);
    for (const cause of ["", "medical", labelled[0].cause]) {
      const ids = await idsWithNoModel(locale, cause);
      expect(ids.length, cause).toBeGreaterThan(0);
      await showList(page, "", locale, cause, ids);
      await showList(page, modelApp, locale, cause, ids);
      const shown = labelled.filter((card) => ids.includes(card.id)).length;
      await expect(page.locator(".browse-list").getByText(labelText(locale))).toHaveCount(shown);
    }
  });
}
