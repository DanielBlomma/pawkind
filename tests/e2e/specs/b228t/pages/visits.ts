import { expect, type Page } from "@playwright/test";

import { apiURL } from "../../b20t/api";
import { messages, type Locale } from "../../campaignText";
import { seeAll } from "../seen";

const shelter = "/shelter-pages/paws-haven-kl";

/** The campaign page and its public steps for a campaign id, and the shelter page. */
export const paths = [
  { name: "campaign", path: (id: string) => `/campaigns/${id}` },
  { name: "donate", path: (id: string) => `/campaigns/${id}/donate` },
  { name: "review", path: (id: string) => `/campaigns/${id}/donate/review?amount=20` },
  { name: "receipt", path: (id: string) => `/campaigns/${id}/donate/receipt?ref=SIM-PAGE-TEST` },
  { name: "sponsor", path: (id: string) => `/campaigns/${id}/sponsor` },
  { name: "shelter", path: () => "/shelter/paws-haven-kl" },
];

/** The read of the page from the API. */
export const readOf = (name: string, id: string) => (name === "shelter" ? shelter : `/campaigns/${id}`);

/** The load error of the page, and its Try again: a button on the shelter page, a link on the others. */
export function errorOf(page: Page, name: string, locale: Locale) {
  const t = messages(locale);
  const main = page.getByRole("main");
  if (name === "shelter") return [main.getByText(t.Browse.loadError), main.getByRole("button", { name: t.Browse.tryAgain })];
  return [main.getByRole("heading", { name: t.Campaign.loadErrorTitle }), main.getByRole("link", { name: t.Campaign.tryAgain })];
}

/** The user sees the load error and its Try again. */
export async function seeError(page: Page, name: string, locale: Locale) {
  for (const item of errorOf(page, name, locale)) await seeAll(item, 1);
}

/** The API gives the data of the page, so only the fault can make the error. */
export async function healthy(page: Page, read: string) {
  expect((await page.request.get(`${apiURL}${read}`)).status()).toBe(200);
}
