import { expect } from "@playwright/test";

import { texts } from "../b19/login";
import { test } from "../consoleErrors";
import { decision, historyLines, logInModerator } from "./moderator";
import { waitingShelter } from "./shelter";

const t = texts.en.Moderation;
const why = "The shelter gave no registration number.";

/** B-26 criteria 1 and 2: a rejection needs a reason, makes a line of the audit history, and the shelter reads it. */
test("the moderator rejects a new shelter with a reason", async ({ page, browser }) => {
  const { member, shelter } = await waitingShelter(browser);
  const moderator = await logInModerator(page);
  const { item, reason, reject } = decision(page, shelter.name);
  await expect(item).toContainText(t.type.shelter);
  await expect(item).toContainText(shelter.email);
  await expect(reject).toBeEnabled();
  await reject.click();
  await expect(item.getByRole("alert")).toHaveText(t.reasonEmpty);
  await expect(reason).toBeFocused();
  await expect(reason).toHaveAttribute("aria-invalid", "true");

  await reason.fill(why);
  await reject.click();
  await expect(item).toHaveCount(0);
  await expect(page.getByRole("status")).toContainText(t.done.shelter.reject.replace("<n>{name}</n>", shelter.name));
  await page.getByRole("link", { name: t.historyLink.replace("{name}", shelter.name) }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.historyTitle);
  await expect(page.locator("ol.moderation-history > li")).toHaveCount(1);
  const lines = (await historyLines(page)).map((dd) => dd.slice(1));
  expect(lines).toEqual([[moderator.email, t.actions.shelter.reject, why]]);

  await member.reload();
  const status = member.getByRole("main").getByRole("alert");
  await expect(status).toContainText(texts.en.Shelter.rejected);
  await expect(status).toContainText(`Reason: ${why}`);
});
