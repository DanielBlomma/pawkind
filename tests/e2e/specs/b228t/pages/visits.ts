import { expect, type Page } from "@playwright/test";

import { apiURL } from "../../b20t/api";
import { messages, type Locale } from "../../campaignText";
import type { Visit } from "../limit";
import { seeAll } from "../seen";

const steps = ["", "/donate", "/donate/review?amount=20", "/donate/receipt?ref=SIM-PAGE-TEST", "/sponsor"];
const shelter = "/shelter-pages/paws-haven-kl";

/** The campaign page, its public steps and the shelter page, each with its read and the check of its load error. */
export function visitsOf(locale: Locale, viewport: Visit["viewport"], id: string, fault: string): Visit[] {
  const t = messages(locale);
  const visit = (path: string, name: string, read: string, error: string) => ({
    path: `/${locale}${path}`,
    viewport,
    name: `page-${fault}-${locale}-${name}`,
    reads: [read],
    error,
    check: (page: Page) => seeAll(page.getByRole("main").getByText(error, { exact: true }), 1),
  });
  const campaign = steps.map((step) => {
    const name = `campaign${step.replace(/\?.*/, "").replaceAll("/", "-")}`;
    return visit(`/campaigns/${id}${step}`, name, `/campaigns/${id}`, t.Campaign.loadErrorTitle);
  });
  return [...campaign, visit("/shelter/paws-haven-kl", "shelter", shelter, t.Browse.loadError)];
}

/** The API gives the campaign and the shelter, so only the fault can make the errors. */
export async function healthy(page: Page, id: string) {
  for (const path of [`/campaigns/${id}`, shelter]) {
    expect((await page.request.get(`${apiURL}${path}`)).status()).toBe(200);
  }
}
