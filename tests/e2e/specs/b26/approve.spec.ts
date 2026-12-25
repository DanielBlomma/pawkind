import { expect } from "@playwright/test";

import { texts } from "../b19/login";
import { test } from "../consoleErrors";
import { decision, logInModerator } from "./moderator";
import { waitingShelter } from "./shelter";

const { Moderation: t, Shelter: s } = texts.en;

/** B-26 criterion 1: an approval needs no reason. The item leaves the queue, and the shelter sees Approved. */
test("the moderator approves a new shelter, and the shelter sees Approved", async ({ page, browser }) => {
  const { member, shelter } = await waitingShelter(browser);
  await logInModerator(page);
  const { item, approve } = decision(page, shelter.name);
  await expect(approve).toBeEnabled();
  await approve.click();
  await expect(item).toHaveCount(0);
  await expect(page.getByRole("status")).toContainText(t.done.shelter.approve.replace("<n>{name}</n>", shelter.name));
  await member.reload();
  await expect(member.getByRole("status").filter({ hasText: s.approved })).toContainText(s.approvedText);
});
