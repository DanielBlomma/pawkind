import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { auditEvents } from "../b22/db";
import { sql } from "../b28/db";

/** The three fields of the editor have these texts. */
export async function expectParts(page: Page, locale: Loc, parts: string[]) {
  const t = texts[locale].DraftEditor.parts;
  const main = page.getByRole("main");
  for (const [i, name] of [t.title, t.story, t.need].entries()) {
    // The web app writes "RM" with a no-break space (formatMoney), the API with a space.
    const value = () => main.getByLabel(name, { exact: true }).inputValue().then((text) => text.replaceAll("\u00a0", " "));
    await expect.poll(value).toBe(parts[i]);
  }
}

/** The status of the campaign, its number of revisions and the parts of its newest revision. */
export function campaignState(slug: string) {
  const query = `SELECT c.status, count(r.id), (array_agg(r.content->'parts' ORDER BY r.number DESC))[1]
    FROM campaigns c JOIN campaign_revisions r ON r.campaign_id = c.id WHERE c.slug = :slug GROUP BY c.status`;
  const [[status, count, parts]] = sql(query, { slug });
  return { status, count, parts };
}

/** Not published: a draft with this number of revisions, no publish event, and no public campaign page. */
export async function expectNotPublic(page: Page, locale: Loc, slug: string, revisions: number) {
  expect(campaignState(slug)).toMatchObject({ status: "draft", count: revisions });
  expect(auditEvents(slug).map(([action]) => action)).not.toContain("campaign.publish");
  expect((await page.request.get(`/${locale}/campaigns/${slug}`)).status()).toBe(404);
}
