import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { texts } from "../b19/login";
import { auditEvents } from "./db";
import { editTitle, previewTitle } from "./editor";
import { approvedShelter, saveInApi } from "./steps";

const t = texts.en;

/** B-22: Approve and publish of an old revision tells the member and shows the newest revision (criterion 3). */
test("a newer revision of a second tab: a message, the newest text, then the publish of the newest", async ({ page, context }) => {
  const main = page.getByRole("main");
  await approvedShelter(page);
  const id = await saveInApi(page);
  await main.getByRole("button", { name: t.DraftEditor.preview }).click();
  await expect(previewTitle(page)).toBeVisible();

  const second = await context.newPage();
  await second.goto(page.url());
  await expect(second.getByRole("main").getByLabel(t.DraftEditor.parts.title)).toBeEnabled();
  await editTitle(second, "The title of the second tab");
  await expect(previewTitle(second)).toHaveText("The title of the second tab");

  await main.getByRole("button", { name: t.DraftEditor.approve }).click();
  await expect(main.getByRole("status").filter({ hasText: t.OwnCampaign.stale })).toBeVisible();
  await expect(previewTitle(page)).toHaveText("The title of the second tab");
  await expect(page).toHaveURL(/\/drafts\//);
  await main.getByRole("button", { name: t.DraftEditor.approve }).click();
  await expect(page).toHaveURL("/en/shelters");
  expect(auditEvents(id).map(([action, revision]) => [action, revision])).toEqual([
    ["campaign.create", 1],
    ["campaign.edit", 2],
    ["campaign.publish", 2],
  ]);
});
