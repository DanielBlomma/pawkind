import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { texts } from "../b19/login";
import { stored } from "./db";
import { editorId } from "./editor";
import { loggedInMember, makeCampaign, typeFacts } from "./flow";

const t = texts.en;
// The limits of the API (services/api/app/shelter_campaigns/schemas.py Facts).
const at = { name: "N".repeat(100), age: "A".repeat(50), care: "C".repeat(300), target: "1,200" };
const over = { name: "N".repeat(101), age: "A".repeat(51), care: "C".repeat(301), target: "1,200" };

/** B-22: facts at the limits of the API save in the API. */
test("facts of 100, 50 and 300 characters save, and the editor opens", async ({ page }) => {
  await loggedInMember(page);
  await makeCampaign(page, "en", at);
  const id = await editorId(page);
  const { facts } = stored(id).revisions[0][1];
  expect([facts.animal_name, facts.age, facts.care_need]).toEqual([at.name, at.age, at.care]);
});

/** B-22: a fact over a limit of the API gets an error in step 2, or the field keeps the limit. Never a refusal at step 3. */
test("facts of 101, 51 and 301 characters: no refusal of the API at Save as draft", async ({ page }) => {
  const main = page.getByRole("main");
  const save = main.getByRole("button", { name: t.NewCampaign.save });
  const refused = main.getByText(t.OwnCampaign.refused);
  await loggedInMember(page);
  await typeFacts(page, "en", over);
  await main.getByRole("button", { name: t.NewCampaign.continue }).click();
  await expect(main.locator('[aria-invalid="true"]').first().or(save)).toBeVisible();
  if (await save.isVisible()) {
    await save.click();
    await expect(main.getByLabel(t.DraftEditor.parts.story).or(refused)).toBeVisible();
  }
  await expect(refused).toHaveCount(0);
});
