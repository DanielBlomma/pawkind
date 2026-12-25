import { randomUUID } from "node:crypto";

import { expect, type Page } from "@playwright/test";

import { api, logInAs } from "../../axeStates/users";
import { emptyAccount, password } from "../b119/donor";

/** A new donor account, logged in: RM 21 to Milo, RM 22 to Bella, and a follow of Coco with no donation. */
export async function donor(page: Page) {
  await newDonor(page);
  for (const [campaign_id, amount] of [["milo-vaccines", 21], ["bella-leg-surgery", 22]] as const) {
    const headers = { "Idempotency-Key": randomUUID() };
    const answer = await page.request.post(`${api}/donations`, { headers, data: { campaign_id, amount } });
    expect(answer.status()).toBe(201);
  }
  expect((await page.request.put(`${api}/donor/follows/coco-food`)).status()).toBe(204);
}

/** A new donor account with no donation, logged in. */
export async function newDonor(page: Page) {
  await logInAs(page.request, { email: await emptyAccount(), password }, "donor");
}
