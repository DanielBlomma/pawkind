import { expect } from "@playwright/test";

import { approvedShelter, saveInApi } from "../b22/steps";
import { stored } from "../b22t/db";
import { approveAsFood } from "../b66/moderator";
import { test } from "../consoleErrors";
import { sendWithoutStep } from "./send";
import { source, writeParts } from "./stub";
import { hiddenAfterEach } from "./hide";

const hide = hiddenAfterEach();

/** B-66 with #2366: a story of exactly 1,000 characters goes to the moderator, and donors see all of it. */
test("a story at the limit of 1,000 characters goes to review and shows in full", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const title = `Kiki limit ${Date.now()}`;
  const story = "Kiki is a calm cat. ".repeat(50).trim().padEnd(1000, "!");
  expect(story.length).toBe(1000);
  await approvedShelter(page);
  const id = hide(await saveInApi(page));
  await writeParts(page, "en", title, { ...source.en, story });
  await sendWithoutStep(page, "en", id, "unavailable");
  expect(stored(id).revisions.at(-1)?.[1].parts.story).toBe(story);
  const mod = await approveAsFood(browser, "en", title, async (item) => {
    await expect(item).toContainText(story);
  });
  expect(mod.errors()).toEqual([]);
  for (const locale of ["en", "ms"]) {
    await page.goto(`/${locale}/campaigns/${id}`);
    await expect(page.getByRole("main")).toContainText(story);
  }
});
