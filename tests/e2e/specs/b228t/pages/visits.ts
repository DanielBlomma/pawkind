import { expect, type Page } from "@playwright/test";

import { apiURL } from "../../b20t/api";
import { messages, type Locale } from "../../campaignText";
import { seeAll } from "../seen";

const steps = ["", "/donate", "/donate/review?amount=20", "/donate/receipt?ref=SIM-PAGE-TEST", "/sponsor"];

/** The campaign page, its public steps and the shelter page, each with the check of its load error. */
export function visitsOf(locale: Locale, viewport: { width: number; height: number }, id: string, fault: string) {
  const t = messages(locale);
  const error = (text: string) => (page: Page) => seeAll(page.getByRole("main").getByText(text, { exact: true }), 1);
  const visits = steps.map((step) => ({
    path: `/${locale}/campaigns/${id}${step}`,
    name: `page-${fault}-${locale}-campaign${step.replace(/\?.*/, "").replaceAll("/", "-")}`,
    check: error(t.Campaign.loadErrorTitle),
  }));
  const shelter = { path: `/${locale}/shelter/paws-haven-kl`, name: `page-${fault}-${locale}-shelter`, check: error(t.Browse.loadError) };
  return [...visits, shelter].map((visit) => ({ ...visit, viewport }));
}

/** The API gives the campaign and the shelter, so only the fault can make the errors. */
export async function healthy(page: Page, id: string) {
  for (const path of [`campaigns/${id}`, "shelter-pages/paws-haven-kl"]) {
    expect((await page.request.get(`${apiURL}/${path}`)).status()).toBe(200);
  }
}

/** The reads of the two pages in the log of the API. */
export const reads = (id: string, end: string) => [`GET /campaigns/${id} ${end}`, `GET /shelter-pages/paws-haven-kl ${end}`];
