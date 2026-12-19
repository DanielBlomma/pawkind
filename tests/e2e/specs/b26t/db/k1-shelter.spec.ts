import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { decision, logInModerator } from "../../b26/moderator";
import { waitingShelter } from "../../b26/shelter";
import { events, state } from "../records";
import { snap } from "../shots";

const { Moderation: t, Shelter: s } = texts.en;
const why = "The shelter gave no registration number.";

/** B-26 criterion 1: the moderator approves one new shelter, and rejects a second one only with a reason. */
test("k1: approve a shelter; a rejection without a reason shows an error and sends nothing", async ({ page, browser }) => {
  const a = await waitingShelter(browser);
  const b = await waitingShelter(browser);
  await logInModerator(page);
  const first = decision(page, a.shelter.name);
  await expect(first.approve).toBeEnabled();
  await first.approve.click();
  await expect(first.item).toHaveCount(0);
  expect(state("shelter", a.shelter.name).status).toBe("approved");

  const second = decision(page, b.shelter.name);
  for (const empty of ["", "   \n  "]) {
    await second.reason.fill(empty);
    await second.reject.click();
    await expect(second.item.getByRole("alert")).toHaveText(t.reasonEmpty);
    await expect(second.reason).toBeFocused();
  }
  await second.item.scrollIntoViewIfNeeded();
  await snap(page, "k1-empty-reason");
  expect(state("shelter", b.shelter.name).status).toBe("waiting_for_review");
  expect(events("shelter", b.shelter.name)).toEqual([]);

  await second.reason.fill("");
  await second.reason.focus();
  await page.keyboard.insertText("x".repeat(501));
  await expect(second.reason).toHaveValue("x".repeat(500));
  await second.reason.fill(why);
  await second.reject.click();
  await expect(second.item).toHaveCount(0);
  await expect(page.getByRole("status")).toContainText(t.done.shelter.reject.replace("{name}", b.shelter.name));
  expect(state("shelter", b.shelter.name).status).toBe("rejected");
  await snap(page, "k1");

  await a.member.reload();
  await expect(a.member.getByRole("main").getByRole("status").filter({ hasText: s.approved })).toBeVisible();
  await b.member.reload();
  await expect(b.member.getByRole("main").getByRole("alert")).toContainText(`Reason: ${why}`);
});
