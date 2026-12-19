import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { decision, logInModerator } from "../../b26/moderator";
import { waitingShelter } from "../../b26/shelter";
import { events, state } from "../records";
import { snap } from "../shots";
import { historyOf } from "../steps";

const t = texts.en.Moderation;
const why = "The email does not belong to a shelter.";

/** B-26 criterion 2: an approval and a rejection of a shelter each make one AuditEvent, and the history shows it. */
test("k2: each shelter decision makes one AuditEvent with the moderator and the reason", async ({ page, browser }) => {
  const a = (await waitingShelter(browser)).shelter.name;
  const b = (await waitingShelter(browser)).shelter.name;
  const { email } = await logInModerator(page);
  const one = { target_type: "shelter", moderator: email, by_member: false, own_tenant: true };
  await decision(page, a).approve.click();
  await expect(page.getByRole("status")).toContainText(a);
  const second = decision(page, b);
  await second.reason.fill(why);
  await second.reject.click();
  await expect(second.item).toHaveCount(0);

  expect(events("shelter", a)).toEqual([{ ...one, action: "shelter.approve", reason: null }]);
  expect(events("shelter", b)).toEqual([{ ...one, action: "shelter.reject", reason: why }]);
  for (const [name, action, reason] of [[a, "approve", t.noReason], [b, "reject", why]]) {
    expect(await historyOf(page, "shelter", state("shelter", name).id)).toEqual([[email, t.actions.shelter[action as "approve"], reason]]);
  }
  await snap(page, "k2-shelter");
});
