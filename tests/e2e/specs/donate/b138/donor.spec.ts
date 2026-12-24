import { randomUUID } from "node:crypto";

import { expect, type Page } from "@playwright/test";

import { scanStates } from "../../axeStates/run";
import { api, logInAs } from "../../axeStates/users";
import { test } from "../../consoleErrors";
import { emptyAccount, password } from "../b119/donor";

// B-138 T2: the donations of a donor change the raised amounts, so the test is in the project "donations".
test.describe.configure({ mode: "serial" });

/** A new donor account, logged in: RM 21 to Milo, RM 22 to Bella, and a follow of Coco with no donation. */
async function donor(page: Page) {
  await logInAs(page.request, { email: await emptyAccount(), password }, "donor");
  for (const [campaign_id, amount] of [["milo-vaccines", 21], ["bella-leg-surgery", 22]] as const) {
    const headers = { "Idempotency-Key": randomUUID() };
    const answer = await page.request.post(`${api}/donations`, { headers, data: { campaign_id, amount } });
    expect(answer.status()).toBe(201);
  }
  expect((await page.request.put(`${api}/donor/follows/coco-food`)).status()).toBe(204);
}

scanStates([
  {
    name: "My animals with two donations and a follow",
    path: "/my-animals",
    user: donor,
    act: (page) => expect(page.locator("#donor-animals + ul > li")).toHaveCount(3),
  },
  {
    name: "the receipt of a logged-in donor after Follow",
    path: "/campaigns/milo-vaccines/donate/receipt?ref=SIM-PAGE-TEST",
    user: donor,
    act: async (page, t) => {
      await page.getByRole("button", { name: t.Donate.follow }).click();
      await expect(page.getByRole("button", { name: t.Donate.following, pressed: true })).toBeVisible();
    },
  },
]);
