import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { texts } from "../b19/login";
import { auditEvents } from "./db";
import { approvedShelter, saveInApi } from "./steps";

const t = texts.en;

/** B-22 criterion 4: a member of another shelter cannot open or change the campaign. */
test("another approved shelter gets the not-found page for the campaign, with no editor", async ({ page, browser }) => {
  await approvedShelter(page);
  const id = await saveInApi(page);
  const url = page.url();
  const other = await (await browser.newContext()).newPage();
  await approvedShelter(other);
  await other.goto(url);
  const main = other.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.DraftEditor.notFoundTitle);
  await expect(main.getByText(t.OwnCampaign.notFoundText)).toBeVisible();
  await expect(main.getByRole("textbox")).toHaveCount(0);
  await other.goto("/en/shelters");
  await expect(other.getByRole("main").getByRole("listitem")).toHaveCount(0);
  expect(auditEvents(id).map(([action]) => action)).toEqual(["campaign.create"]);
});
