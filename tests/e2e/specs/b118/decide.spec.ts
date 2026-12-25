import { expect } from "@playwright/test";

import { decision } from "../b26/moderator";
import { test } from "../consoleErrors";
import { demoTexts, expectFourItems } from "./demo";
import { recordedWeb, startRecorded, stopRecorded, writeRequests } from "./recorded";

test.describe.configure({ mode: "serial" });
test.beforeAll(startRecorded);
test.afterAll(stopRecorded);

const { m, d } = demoTexts("en");
const done = (kind: "shelter" | "campaign", action: "approve" | "reject", name: string) =>
  m.done[kind][action].replace("<n>{name}</n>", name);

/** B-118 criterion 3: Approve and Reject change the demo items in the tab only; the API gets no write request. */
test("demo decisions change only the tab, send no write request to the API, and a reload starts again", async ({
  page,
}) => {
  await page.goto(`${recordedWeb}/en/moderation/demo`);
  await expectFourItems(page, "en");
  const status = page.getByRole("main").getByRole("status");

  await decision(page, d.newShelter).approve.click();
  // The decision is done: a server action would have its answer from the API now.
  await page.waitForLoadState("networkidle");
  expect(writeRequests()).toEqual([]);
  await expect(status).toHaveText(done("shelter", "approve", d.newShelter));

  const review = decision(page, d.review.name);
  await review.reject.click();
  await expect(review.item.getByRole("alert")).toHaveText(m.reasonEmpty);
  await review.reason.fill("The quote of the vet is missing.");
  await review.reject.click();
  await expect(status).toHaveText(done("campaign", "reject", d.review.name));

  await decision(page, d.reported.name).approve.click();
  await expect(status).toHaveText(done("campaign", "approve", d.reported.name));
  await expect(page.locator("main li.moderation-item")).toHaveCount(0);
  await expect(page.locator("main li.moderation-flagged")).toContainText(d.flaggedReason);

  await page.reload();
  await expectFourItems(page, "en");
  expect(writeRequests()).toEqual([]);
});
