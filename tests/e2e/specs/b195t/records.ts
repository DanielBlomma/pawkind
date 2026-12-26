import { expect, type Page } from "@playwright/test";

import { recordsOfKey } from "../b31/db";
import { sql } from "../b28/db";

/** The number of sponsorship records with this campaign, for each key. */
export const recordCount = (id: string) =>
  Number(sql("SELECT count(*) FROM sponsor_preferences s JOIN campaigns c ON c.id = ANY(s.campaign_ids) WHERE c.slug = :id", { id })[0][0]);

/** The test sent one key, and the database has one record of it: the reference of the page, the amount and the campaigns. */
export function expectRecord(page: Page, keys: Set<string>, amount: number, campaignIds: string[]) {
  const reference = new URL(page.url()).searchParams.get("ref");
  expect(keys.size).toBe(1);
  expect(recordsOfKey([...keys][0])).toEqual([{ reference, amount, campaignIds }]);
}
