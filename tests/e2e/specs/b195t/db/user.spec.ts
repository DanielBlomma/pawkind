import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { expectSeen } from "../../b158t/seen";
import { main } from "../list";
import { expectConfirmation, expectReview, type Parts } from "../parts";
import { expectRecord } from "../records";
import { changeLanguage, confirm } from "../steps";
import { test } from "../test";

// B-195: what a user expects of the pages around the flow, with the campaign that has a Malay title.
test("a change of the language on the review and the confirmation, and the sponsor dashboard", async ({ page, member, keys }) => {
  const { id, title, animal } = member.translated;
  const parts = (name: string): Parts => [[[`${name} – ${member.shelter}`, "RM 500"]], "RM 500", [id]];
  const english = `Help ${animal.name}: Eye surgery`;
  const [en, ms] = [parts(english), parts(title)];
  await page.goto(`/en/sponsors/review?campaigns=${id}&amount=500`);
  await expectReview(page, "en", ...en);
  await changeLanguage(page, "en", "ms");
  await expectReview(page, "ms", ...ms);
  await confirm(page, "ms");
  const reference = await expectConfirmation(page, "ms", ...ms);
  await changeLanguage(page, "ms", "en");
  expect(await expectConfirmation(page, "en", ...en)).toBe(reference);
  expectRecord(reference, keys, 500, [id]);

  await main(page).getByRole("link", { name: texts.en.Sponsors.openDashboard }).click();
  await expect(page).toHaveURL("/en/sponsors/dashboard");
  const card = main(page).getByRole("listitem").filter({ hasText: english });
  await expect(card).toContainText(member.shelter);
  await expect(card.getByRole("definition").first()).toHaveText("RM 500");
  await expectSeen(card);
  await expect(main(page)).not.toContainText(id);
});
