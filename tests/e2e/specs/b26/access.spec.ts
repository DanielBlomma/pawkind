import { expect } from "@playwright/test";

import { makeMember } from "../b19/accounts";
import { logIn, texts } from "../b19/login";
import { test } from "../consoleErrors";
import { logInModerator } from "./moderator";

const t = texts.en.Moderation;
// Queue data: the group headings, the item headings, the decision controls and the API error.
const queueParts = "main h2, main h3, main textarea, main .moderation-item";

/** B-26 criterion 4: only the moderator role opens the review queue. */
test("a visitor without login sees no queue data, only Log in", async ({ page }) => {
  await page.goto("/en/moderation");
  const main = page.getByRole("main");
  await expect(main.getByText(t.loginNeeded)).toBeVisible();
  await expect(page.locator(queueParts)).toHaveCount(0);
  await expect(main.getByRole("button")).toHaveCount(0);
  await main.getByRole("link", { name: t.logIn }).click();
  await expect(page).toHaveURL("/en/shelters/login");
});

test("a shelter member sees no queue data", async ({ page }) => {
  await logIn(page, makeMember("paws-haven-kl"));
  for (const path of ["/en/moderation", "/en/moderation/shelters/paws-haven-kl", "/en/moderation/campaigns/milo-vaccines"]) {
    await page.goto(path);
    await expect(page.getByRole("main").getByText(t.notModerator)).toBeVisible();
    await expect(page.locator(`${queueParts}, main ol`)).toHaveCount(0);
  }
});

test("the moderator logs in and goes to the review queue; For shelters also opens it", async ({ page }) => {
  const account = await logInModerator(page, "ms");
  await expect(page.getByRole("main")).toContainText(texts.ms.Shelter.loggedInAs.replace("{email}", account.email));
  await page.goto("/en/shelters");
  await expect(page).toHaveURL("/en/moderation");
  await expect(page.getByRole("heading", { level: 2, name: t.campaignsTitle })).toBeVisible();
});
