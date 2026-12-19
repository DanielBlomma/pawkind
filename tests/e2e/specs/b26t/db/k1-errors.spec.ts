import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { api } from "../../b26/db/campaigns";
import { decision, logInModerator } from "../../b26/moderator";
import { events, fault, sessionOf, state } from "../records";
import { campaigns } from "../setup";
import { snap } from "../shots";

const t = texts.en.Moderation;
const made = campaigns("in_review");

/** B-26 criterion 1: an API error, a wrong reason in the API, and a second decision on the same item. */
test("k1: an API error and a second decision show an error", async ({ page, browser, request }) => {
  const [{ slug, name }] = made;
  const account = await logInModerator(page);
  const first = decision(page, name);
  fault("campaign", slug, true);
  await first.reason.fill("The vet letter has no date.");
  await first.reject.click();
  await expect(first.item.getByRole("alert")).toHaveText(t.errors.unavailable);
  await expect(first.item).toHaveCount(1);
  await first.item.scrollIntoViewIfNeeded();
  await snap(page, "k1-api-error");
  expect(state("campaign", slug).status).toBe("in_review");
  expect(events("campaign", slug)).toEqual([]);
  fault("campaign", slug, false);

  const headers = await sessionOf(account);
  for (const data of [{ reason: "x".repeat(501) }, { reason: "   " }, {}]) {
    expect((await request.post(`${api}/moderation/campaigns/${slug}/reject`, { headers, data })).status()).toBe(422);
  }

  const other = await (await browser.newContext()).newPage();
  await logInModerator(other);
  await first.approve.click();
  await expect(first.item).toHaveCount(0);
  const late = decision(other, name);
  await late.reason.fill("A second decision.");
  await late.reject.click();
  await expect(late.item.getByRole("alert")).toHaveText(t.errors.notInQueue);
  expect(state("campaign", slug).status).toBe("published");
  expect(events("campaign", slug).map((e) => e.action)).toEqual(["campaign.approve"]);
});
