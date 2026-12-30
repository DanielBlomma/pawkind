import { expect, type Page } from "@playwright/test";

import { progressText, type Locale } from "../../campaignText";
import { seeAll, seeTexts } from "../seen";

const milo = { en: "Vaccines for Milo", ms: "Vaksin untuk Milo" };

/** The campaign page of Milo and the page of Paws Haven KL: the title, and a value of the API in the page. */
export const dataPages = [
  {
    name: "campaign",
    path: "campaigns/milo-vaccines",
    read: "/campaigns/milo-vaccines",
    title: milo,
    text: (locale: Locale) => progressText(locale, 120, 500),
  },
  {
    name: "shelter",
    path: "shelter/paws-haven-kl",
    read: "/shelter-pages/paws-haven-kl",
    title: { en: "Paws Haven KL", ms: "Paws Haven KL" },
    text: (locale: Locale) => milo[locale],
  },
];

/** The user sees the title and the value, and the API gave the read of the page. */
export async function expectData(page: Page, { read, title, text }: (typeof dataPages)[number], locale: Locale, log: string[]) {
  const main = page.getByRole("main");
  await seeTexts(main.getByRole("heading", { level: 1 }), [title[locale]]);
  await seeAll(main.getByText(text(locale)).first(), 1);
  expect(log).toContain(`GET ${read} 200`);
}
