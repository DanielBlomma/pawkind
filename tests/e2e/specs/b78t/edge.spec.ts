import { expect } from "@playwright/test";

import { settings } from "../../../../apps/web/lib/settings";
import { proof } from "../b12t-proof";
import { test } from "../consoleErrors";
import { saveSettings } from "../pages";
import { clippers } from "./clip";
import { differences } from "./compare";
import { reference } from "./discover";
import { longTitleCampaign, overflow, title } from "./longTitle";
import { looks } from "./looks";

test("ms, Larger text, 320 CSS px: a title of 1,000 characters fits the preview and the dashboard", async ({ page }) => {
  expect(title).toHaveLength(1000);
  const ref = await reference(page, "ms");
  await saveSettings(page, { [settings.largeText.key]: settings.largeText.on });
  const list = JSON.stringify([longTitleCampaign]);
  await page.addInitScript((value) => sessionStorage.setItem("pawkind-new-campaigns", value), list);
  await page.setViewportSize({ width: 320, height: 800 });
  for (const path of ["/ms/shelters/drafts/long-title", "/ms/shelters/demo"]) {
    await page.goto(path);
    await expect(page.locator("main").getByText(title, { exact: true }).first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(overflow, title), path).toEqual([0, 0, 0]);
    expect(await page.evaluate(clippers, title), path).toEqual([]);
    if (path.endsWith("demo")) await proof(page, "k4", [1280, 390, 320]);
    expect(differences(await page.evaluate(looks, "main"), ref), path).toEqual([]);
  }
});
