import { randomUUID } from "node:crypto";

import { expect, request } from "@playwright/test";

import { test } from "../../consoleErrors";
import { signUp } from "../b119/account";
import { donate, newEmail, password } from "../b119/donor";
import { api, claimTokenOf } from "./claim";
import { accountOfReceipt } from "./db";

// B-119 K2 edge cases: a second claim of the same receipt, and a claim of another donor.

test("a second claim changes nothing, and no other donor can claim the receipt", async ({ page }) => {
  const email = newEmail();
  const reference = await donate(page);
  const token = await claimTokenOf(page, reference);
  await signUp(page, email);
  // The same donor claims again with the same token: no change.
  const again = await page.request.post(`${api}/donor/claims`, { data: { reference, claim_token: token } });
  expect(again.status()).toBe(204);
  await page.goto("/en/my-animals");
  await expect(page.locator("#donor-donations + ul > li")).toHaveCount(1);

  // Another donor with the token gets 409, and with another token 404. The receipt stays in the first account.
  const other = await request.newContext();
  expect((await other.post(`${api}/auth/donor-signup`, { data: { email: newEmail(), password } })).status()).toBe(201);
  expect((await other.post(`${api}/donor/claims`, { data: { reference, claim_token: token } })).status()).toBe(409);
  expect((await other.post(`${api}/donor/claims`, { data: { reference, claim_token: randomUUID() } })).status()).toBe(404);
  expect(((await (await other.get(`${api}/donor/animals`)).json()) as { donations: [] }).donations).toEqual([]);
  await other.dispose();
  expect(accountOfReceipt(reference)).toBe(email);

});
