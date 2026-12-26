import { randomUUID } from "node:crypto";

import { expect, type Page } from "@playwright/test";

import { api } from "../../b26/db/campaigns";

/** One simulated donation to the campaign now. Gives its amount. */
export async function donate(page: Page, campaign_id: string) {
  const amount = 50;
  const headers = { "Idempotency-Key": randomUUID() };
  const answer = await page.request.post(`${api}/donations`, { headers, data: { campaign_id, amount } });
  expect(answer.status()).toBe(201);
  return amount;
}
