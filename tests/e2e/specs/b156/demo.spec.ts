import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { pdf, sentWithFile } from "./api";
import { evidenceOf, toStep2 } from "./steps";

/** B-156 with #3112: the evidence file of the demo shelter stays in the browser. */
test("the demo shelter sends no file", async ({ page }) => {
  const sent = sentWithFile(page);
  const { t, main, field } = evidenceOf(page, "ms");
  await page.goto("/ms/shelters/demo");
  await toStep2(page, "ms", pdf);
  await expect(field).toHaveAccessibleDescription(new RegExp(t.NewCampaign.evidenceHint));
  await main.getByRole("button", { name: t.NewCampaign.continue }).click();
  await main.getByRole("button", { name: t.DraftEditor.send }).click();
  await expect(page).toHaveURL("/ms/shelters/demo");
  expect(sent).toEqual([]);
});
