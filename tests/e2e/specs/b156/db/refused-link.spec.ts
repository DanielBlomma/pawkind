import { expect } from "@playwright/test";

import { reviewOf, sentWithEvidence } from "../review";
import { test } from "./member";

/** B-156: an error answer (the login ended, or the file is lost) gives no file, and the queue stays open. */
test("after the login ended, the link gives no file and the queue stays", async ({ page, browser, shelter }) => {
  const title = `Kiki refused ${Date.now()}`;
  await sentWithEvidence(page, "en", shelter, title);
  const { page: queue, item, link } = await reviewOf(browser, "en", title, shelter.moderator);
  await queue.context().clearCookies();
  const [download] = await Promise.all([queue.waitForEvent("download"), link.click()]);
  expect(await download.failure()).not.toBeNull();
  await expect(queue).toHaveURL("/en/moderation");
  await expect(item).toBeVisible();
});
