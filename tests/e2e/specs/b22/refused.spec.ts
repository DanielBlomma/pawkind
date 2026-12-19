import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { texts } from "../b19/login";
import { auditEvents } from "./db";
import { editTitle, previewTitle } from "./editor";
import { approvedShelter, saveInApi } from "./steps";

const t = texts.en;

/** B-22: the API refuses an edit of a campaign that is not a draft. The page says it and keeps the typed text. */
test("an edit after the publish in another tab: the error, and the typed text stays", async ({ page, context }) => {
  const main = page.getByRole("main");
  await approvedShelter(page);
  const id = await saveInApi(page);
  const second = await context.newPage();
  await second.goto(page.url());
  await second.getByRole("main").getByRole("button", { name: t.DraftEditor.preview }).click();
  await second.getByRole("main").getByRole("button", { name: t.DraftEditor.approve }).click();
  await expect(second).toHaveURL("/en/shelters");

  await editTitle(page, "A text that I typed");
  await expect(main.getByRole("alert")).toHaveText(t.OwnCampaign.refused);
  await expect(main.getByLabel(t.DraftEditor.parts.title)).toHaveValue("A text that I typed");
  await expect(previewTitle(page)).toHaveCount(0);
  expect(auditEvents(id).map(([action]) => action)).toEqual(["campaign.create", "campaign.publish"]);
});
