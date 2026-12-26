import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { texts } from "../b19/login";
import { lunaCard, saveLunaFrom } from "../b19/drafts";
import { approve, waitingIdOf } from "../b62t/review";
import { newShelter, signUpWith } from "../b62/signup";
import { auditEvents } from "./db";
import { cardOf, editTitle, previewTitle, saveText } from "./editor";
import { sendButton } from "./send";

const t = texts.en;

/** B-22 with B-64: after the approval, the first automatic save moves a draft of the waiting time from the tab to the API. */
test("a draft of the waiting time goes to the API at the first change after the approval, then the shelter sends it", async ({ page }) => {
  const main = page.getByRole("main");
  const shelter = newShelter();
  await signUpWith(page, shelter);
  await saveLunaFrom(page);
  await expect(page).toHaveURL("/en/shelters");
  approve(waitingIdOf(shelter.email));
  await page.reload();
  await main.getByRole("link", { name: t.DraftEditor.editLink }).click();
  await expect(previewTitle(page)).toHaveText("Help Luna: Eye surgery");
  await editTitle(page, "Luna sees again");
  await saveText(page);
  expect(await page.evaluate(() => Object.entries(sessionStorage).filter(([key]) => key.startsWith("pawkind-new")))).toEqual([[expect.any(String), "[]"]]);
  await expect(lunaCard(page)).toHaveCount(0);
  await cardOf(page, "Luna sees again").getByRole("link", { name: t.DraftEditor.editLink }).click();
  await expect(page).toHaveURL(/\/en\/shelters\/drafts\/luna-[^/?]+\?dashboard=own$/);
  const id = new URL(page.url()).pathname.split("/").at(-1) as string;

  await (await sendButton(page)).click();
  await expect(page).toHaveURL("/en/shelters");
  await expect(cardOf(page, "Luna sees again")).toContainText(t.Shelter.status.inReview);
  const actions = auditEvents(id).map(([action]) => action);
  expect([actions[0], actions.at(-1)]).toEqual(["campaign.create", "campaign.publish"]);
});
