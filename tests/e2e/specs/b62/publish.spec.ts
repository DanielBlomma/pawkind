import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { texts } from "../b19/login";
import { lunaCard, saveLunaFrom } from "../b19/drafts";
import { newShelter, signUpWith } from "./signup";

const t = texts.en;

/** B-62: a shelter that waits for review can prepare a campaign, and sees why it cannot publish it yet. */
test("a new shelter saves a draft, and its preview has no Approve and publish but the reason", async ({ page }) => {
  const main = page.getByRole("main");
  await signUpWith(page, newShelter());
  await expect(page).toHaveURL("/en/shelters");
  await saveLunaFrom(page);
  await expect(page).toHaveURL("/en/shelters");
  await expect(lunaCard(page)).toBeVisible();
  await main.getByRole("link", { name: "Edit draft" }).click();
  await main.getByRole("button", { name: t.DraftEditor.preview }).click();
  await expect(main.getByRole("article")).toBeVisible();
  await expect(main.getByRole("button", { name: t.DraftEditor.approve })).toHaveCount(0);
  await expect(main.getByRole("status").filter({ hasText: t.Shelter.waiting })).toContainText(t.Shelter.waitingText);
  await expect(main.getByRole("button", { name: t.DraftEditor.backToEdit })).toBeVisible();
});
