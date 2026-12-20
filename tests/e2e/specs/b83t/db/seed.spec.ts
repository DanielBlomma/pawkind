import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { queueItem } from "../../b26/moderator";
import { test } from "../../consoleErrors";
import { moderator, queueFiles } from "../queue";

/** B-83: the seed campaign in review has no evidence row, and the queue still says so, as before the change. */
test("seed: Dental care for Gebu still shows no evidence file", async ({ browser }) => {
  const mod = await moderator(browser, "en");
  const item = queueItem(mod.page, "Dental care for Gebu");
  await expect(item.getByText(texts.en.Moderation.noEvidence, { exact: true })).toBeVisible();
  await expect(item.locator(".moderation-evidence")).toHaveCount(0);
  expect(await queueFiles(mod.cookie, "gebu-dental-care")).toEqual([]);
  expect(mod.errors()).toEqual([]);
});
