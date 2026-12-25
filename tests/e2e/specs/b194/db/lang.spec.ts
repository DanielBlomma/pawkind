import { expect } from "@playwright/test";

import { axeInEachTheme } from "../../b62/axe";
import { test } from "../member";
import { pay } from "../pay";

// #3389: the campaign has no translation, so the ms pages show the title in English with lang en.
test("ms: a title with no translation has lang en on each step, and axe finds no serious issue", async ({ page, member }) => {
  test.setTimeout(120_000);
  const { id, title } = member.campaign;
  await page.goto(`/ms/campaigns/${id}/donate/review?amount=20`);
  const reference = await pay(page, "ms", id);
  for (const [step, count] of [["", 1], ["/review?amount=20", 2], [`/receipt?ref=${reference}`, 2]] as const) {
    await page.goto(`/ms/campaigns/${id}/donate${step}`);
    await expect(page.locator('main [lang="en"]')).toHaveText(Array(count).fill(title));
    await axeInEachTheme(page);
  }
});
