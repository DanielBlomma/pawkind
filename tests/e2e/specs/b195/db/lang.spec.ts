import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { axeInEachTheme } from "../../b62/axe";
import { test } from "../sponsor";

// #3389: the campaign has no translation, so the ms pages show its name in English with lang en.
test("ms: the name of a campaign with no translation has lang en, and axe finds no serious issue", async ({ page, member, amount }) => {
  test.setTimeout(120_000);
  const { id, title } = member.campaign;
  const t = texts.ms.Sponsors;
  await page.goto(`/ms/sponsors/review?campaigns=${id}&amount=${amount}`);
  await expect(page.locator('dt [lang="en"]')).toHaveText(title);
  await axeInEachTheme(page);
  await page.getByRole("button", { name: t.confirm }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.confirmationTitle);
  await expect(page.locator('dt [lang="en"]')).toHaveText(title);
  await axeInEachTheme(page);
});
