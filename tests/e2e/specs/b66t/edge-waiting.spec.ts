import { expect } from "@playwright/test";

import { photo } from "../b12t";
import { texts } from "../b19/login";
import { cookieOf, shelterOf } from "../b22t/api";
import { makeCampaign } from "../b22t/flow";
import { newShelter, signUpWith } from "../b62/signup";
import { test } from "../consoleErrors";
import { refusesEachWrite } from "./access";

const t = texts.en.DraftEditor;

/** B-66: a shelter that waits for review has no place step and no send, and the API refuses each B-66 write. The
 * editor does not say that the shelter approves the campaign (#3242): the moderator approves it. */
test("a waiting shelter cannot send a campaign", async ({ page, context }) => {
  const main = page.getByRole("main");
  await signUpWith(page, newShelter());
  await makeCampaign(page);
  await main.getByRole("link", { name: t.editLink }).click();
  await expect(main.getByRole("button", { name: t.preview })).toBeVisible();
  await expect(main).not.toContainText("before you approve it");
  await main.getByRole("button", { name: t.preview }).click();
  await expect(main.getByText(t.previewIntroWaiting)).toBeVisible();
  await expect(main.getByRole("button", { name: t.send })).toHaveCount(0);
  await expect(main.getByLabel(t.placeLabel)).toHaveCount(0);
  const cookie = await cookieOf(context);
  await refusesEachWrite(cookie, await shelterOf(cookie), "x", (await photo(page)).buffer, [403]);
});
