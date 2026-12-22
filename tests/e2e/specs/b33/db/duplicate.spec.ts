import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { decision, logInModerator } from "../../b26/moderator";
import { dropCampaign } from "../../b26/db/campaigns";
import { line, makePair, story } from "./pair";

const t = texts.en.Moderation;
let pair: ReturnType<typeof makePair>;
test.beforeAll(() => (pair = makePair()));
test.afterAll(() => [pair.first, pair.copy].forEach((campaign) => dropCampaign(campaign.slug)));

/** B-33: the queue marks a possible duplicate with the other campaign, and shows script text of the API as plain text (project "donations"). */
for (const width of [1280, 390]) test(`the queue marks a possible duplicate and shows script text only as plain text (${width})`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 });
  page.on("dialog", (dialog) => {
    throw new Error(`A dialog opened: ${dialog.message()}`);
  });
  await logInModerator(page);
  const { item, approve, reject } = decision(page, pair.first.name);
  const storyFact = item.locator(".moderation-facts > div").filter({ has: page.getByText(t.story, { exact: true }) });
  await expect(storyFact.locator("dd")).toHaveText(story);
  await expect(item.locator(".moderation-mark")).toHaveText(t.duplicateTitle);
  const lines = item.locator(".moderation-duplicates li");
  await expect(lines).toHaveText([line("story", pair.copy.name), line("photo", pair.copy.name)]);
  for (const shown of [item.locator(".moderation-mark"), lines.first(), lines.last()]) await expect(shown).toBeVisible();
  await item.screenshot({ path: `../../.orkestern/bevis/k2-${width}.png` });
  await expect(page.locator("main script, main img[src='x']")).toHaveCount(0);
  expect(await page.evaluate(() => (window as { pk?: number }).pk)).toBeUndefined();
  // The mark never decides: both buttons stay for the moderator.
  await expect(approve).toBeEnabled();
  await expect(reject).toBeEnabled();
});
