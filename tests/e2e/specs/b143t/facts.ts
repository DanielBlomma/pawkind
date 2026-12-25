import { expect, type Page } from "@playwright/test";

import type { Loc } from "../b19/login";
import { api } from "../b26/db/campaigns";
import type { Facts } from "./file";

const words = { en: "raised of", ms: "terkumpul daripada" };
const plain = (text: string) => text.replaceAll(" ", " ");

/** The approved facts of a public campaign that its share image must show, from GET /campaigns/{id} of the API. */
export async function factsOf(page: Page, id: string, locale: Loc): Promise<Facts & { raised: number }> {
  const { name, raised, target, animal } = await (await page.request.get(`${api}/campaigns/${id}`)).json();
  const [now, all] = [raised, target].map((amount: number) => `RM ${amount.toLocaleString("en")}`);
  const progress = `${now} ${words[locale]} ${all} (${Math.round((raised / target) * 100).toLocaleString("en")}%)`;
  const photo = animal.image.startsWith("/campaigns/") ? `/api${animal.image}` : animal.image;
  return { title: name[locale], progress, photo, full: Math.min(raised / target, 1), raised };
}

/** The campaign page shows the same title and progress to a donor, in another tab. */
export async function expectOnPage(page: Page, id: string, locale: Loc, { title, progress }: Facts) {
  const donor = await page.context().newPage();
  await donor.goto(`/${locale}/campaigns/${id}`);
  await expect(donor.getByRole("heading", { level: 1 })).toHaveText(title);
  expect(plain(await donor.locator(".campaign-progress-text").first().innerText())).toBe(progress);
  await donor.close();
}
