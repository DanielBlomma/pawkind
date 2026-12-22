import { expect } from "@playwright/test";

import { decision } from "../b26/moderator";
import { test } from "../consoleErrors";
import { demoTexts, expectFourItems } from "./demo";

const { m, d } = demoTexts("en");
// Queue data: the group headings, the item headings, the decision controls and the API error.
const queueParts = "main h2, main h3, main textarea, main .moderation-item, main ol";

/** B-118 criterion 4: after the demo, the real queue and its history pages still need the moderator login. */
test("after demo decisions, a visitor without login still cannot open the real queue", async ({ page }) => {
  await page.goto("/en/moderation/demo");
  await expectFourItems(page, "en");
  await decision(page, d.newShelter).approve.click();
  await expect(page.locator("main li.moderation-item")).toHaveCount(2);

  for (const path of [
    "/en/moderation",
    "/en/moderation/shelters/paws-haven-kl",
    "/en/moderation/campaigns/milo-vaccines",
  ]) {
    await page.goto(path);
    await expect(page.getByRole("main").getByText(m.loginNeeded)).toBeVisible();
    await expect(page.locator(queueParts)).toHaveCount(0);
    await expect(page.getByRole("main").getByRole("button")).toHaveCount(0);
  }
  // The demo gives no session: no cookie other than the locale.
  const names = (await page.context().cookies()).map((cookie) => cookie.name);
  expect(names.filter((name) => name !== "NEXT_LOCALE")).toEqual([]);
});
