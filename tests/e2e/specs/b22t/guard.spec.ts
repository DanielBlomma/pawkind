import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { texts } from "../b19/login";
import { newShelter, signUpWith } from "../b62/signup";
import { call, campaignPath, cookieOf, shelterOf } from "./api";
import { makeCampaign } from "./flow";

const t = texts.en;
const facts = { animal_name: "Kiki", species: "cat", care_need: "Leg", target: 100, evidence: { name: "v.pdf", type: "application/pdf" } };
const parts = { title: "a", story: "b", need: "c" };

/** B-22: a shelter that waits for review, and a call without login, save and publish nothing in the API. */
test("a waiting shelter and no login: no save and no publish", async ({ page, context }) => {
  const main = page.getByRole("main");
  await signUpWith(page, newShelter());
  await expect(page).toHaveURL("/en/shelters");
  await makeCampaign(page);
  await expect(page).toHaveURL("/en/shelters");
  await main.getByRole("link", { name: t.DraftEditor.editLink }).click();
  await main.getByRole("button", { name: t.DraftEditor.preview }).click();
  await expect(main.getByText(t.DraftEditor.previewIntroWaiting)).toBeVisible();
  await expect(main.getByRole("button", { name: t.DraftEditor.approve })).toHaveCount(0);

  const cookie = await cookieOf(context);
  const list = campaignPath(await shelterOf(cookie));
  expect(await call(cookie, list)).toEqual({ status: 200, body: [] });
  const made = await call(cookie, list, { locale: "en", facts });
  expect(made).toEqual({ status: 403, body: { detail: "Waiting for review" } });
  for (const [path, body] of [
    [list, { locale: "en", facts }],
    [campaignPath("paws-haven-kl", "x", "/revisions"), { parts }],
    [campaignPath("paws-haven-kl", "x", "/publish"), { revision: 1 }],
  ] as const) {
    expect(await call("", path, body)).toEqual({ status: 401, body: { detail: "Login required" } });
  }
  expect(await call(cookie, list)).toEqual({ status: 200, body: [] });
});
