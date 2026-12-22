import { randomUUID } from "node:crypto";

import { expect, request, type Page } from "@playwright/test";

import en from "../../../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../../../apps/web/messages/ms.json" with { type: "json" };
import { receiptRef } from "../steps";

export const texts = { en, ms };
export type Loc = keyof typeof texts;
export const password = "a long demo password";
/** A new email for each test: the demo reset deletes each donor account that is not demo. */
export const newEmail = () => `donor-${randomUUID()}@example.org`;

/** A donation of RM 20 to Milo with the default DuitNow QR. It gives the receipt reference. */
export async function donate(page: Page, locale: Loc = "en") {
  await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=20`);
  await page.getByRole("button", { name: texts[locale].Donate.paid }).click();
  return receiptRef(page);
}

const apiURL = `http://127.0.0.1:${Number(process.env.E2E_PORT_BASE ?? 11000) + 1}`;

/** The text of the newest progress update of a campaign in the API, in a language. */
export async function newestUpdate(page: Page, campaignId: string, locale: Loc) {
  const detail = await (await page.request.get(`${apiURL}/campaigns/${campaignId}`)).json();
  return detail.updates[0].text[locale] as string;
}

/** A donor account with no donation, made in the API with its own cookies, so the page is not logged in. */
export async function emptyAccount() {
  const api = await request.newContext();
  const answer = await api.post(`${apiURL}/auth/donor-signup`, { data: { email: newEmail(), password } });
  expect(answer.status()).toBe(201);
  const { email } = (await answer.json()) as { email: string };
  await api.dispose();
  return email;
}
