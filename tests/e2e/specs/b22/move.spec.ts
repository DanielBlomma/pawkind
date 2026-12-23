import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { texts } from "../b19/login";
import { lunaCard, saveLunaFrom } from "../b19/drafts";
import { approve, waitingIdOf } from "../b62t/review";
import { newShelter, signUpWith } from "../b62/signup";
import { auditEvents } from "./db";
import { cardOf, previewTitle } from "./editor";
import { sendButton } from "./send";

const t = texts.en;

/** B-22 with B-64: after the approval, Preview moves a draft of the waiting time from the tab to the API. */
test("a draft of the waiting time goes to the API on Preview after the approval, then the shelter publishes it", async ({ page }) => {
  const main = page.getByRole("main");
  const shelter = newShelter();
  await signUpWith(page, shelter);
  await saveLunaFrom(page);
  await expect(page).toHaveURL("/en/shelters");
  approve(waitingIdOf(shelter.email));
  await page.reload();
  await main.getByRole("link", { name: t.DraftEditor.editLink }).click();
  await main.getByRole("button", { name: t.DraftEditor.preview }).click();
  await expect(previewTitle(page)).toHaveText("Help Luna: Eye surgery");
  await expect(page).toHaveURL(/\/en\/shelters\/drafts\/luna-[^/?]+\?dashboard=own$/);
  const id = new URL(page.url()).pathname.split("/").at(-1) as string;
  expect(await page.evaluate(() => Object.values(sessionStorage))).toEqual(["[]"]);

  await (await sendButton(page)).click();
  await expect(page).toHaveURL("/en/shelters");
  await expect(cardOf(page, "Help Luna: Eye surgery")).toContainText(t.Shelter.status.inReview);
  await expect(lunaCard(page)).toHaveCount(0);
  const actions = auditEvents(id).map(([action]) => action);
  expect([actions[0], actions.at(-1)]).toEqual(["campaign.create", "campaign.publish"]);
});
