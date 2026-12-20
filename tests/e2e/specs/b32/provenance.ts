import { expect, type Browser, type Page } from "@playwright/test";

import { seriousAxeIssues } from "../axeSteps";
import { makeMember } from "../b19/accounts";
import { logIn, texts, type Loc } from "../b19/login";

/** The provenance page of a campaign (B-32 T3). */
export const provenancePath = (locale: Loc, slug: string) => `/${locale}/provenance/${slug}`;

/** Each item of the history: the first line (what occurred), then the dd texts. The "When" text is a pattern. */
export async function provenanceLines(page: Page, locale: Loc) {
  const items = await page.getByRole("main").locator("ol.provenance-list > li").all();
  const at = new RegExp(`^\\d{1,2} \\S+ \\d{4}, \\d{2}:\\d{2} \\(${locale === "en" ? "Malaysia time" : "waktu Malaysia"}\\)$`);
  const lines = await Promise.all(
    items.map(async (item) => [await item.locator(".provenance-what").textContent(), ...(await item.locator("dd").allTextContents())]),
  );
  for (const line of lines) expect(line[1]).toMatch(at);
  return lines.map(([what, , ...rest]) => [what, ...rest]);
}

/** The page shows only the no-access message: the heading, the message and no history list. */
export async function expectNoAccess(page: Page, locale: Loc) {
  const t = texts[locale].Provenance;
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.title);
  await expect(main.getByText(t.noAccess)).toBeVisible();
  await expect(main.locator("ol.provenance-list")).toHaveCount(0);
  expect(await seriousAxeIssues(page)).toEqual([]);
}

/** The history lines that a new member of the shelter sees on the page of the path, in a new page. */
export async function memberSees(browser: Browser, shelter: string, locale: Loc, path: string) {
  const page = await browser.newPage();
  await logIn(page, makeMember(shelter), locale);
  await page.goto(path);
  const lines = await provenanceLines(page, locale);
  await page.close();
  return lines;
}
