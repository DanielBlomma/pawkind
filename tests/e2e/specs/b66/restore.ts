import { sql } from "../b28/db";
import { test as base } from "../consoleErrors";

const approved = "SELECT CAST(id AS text) FROM shelters WHERE review_status = 'approved'";
const placed = "SELECT CAST(id AS text) FROM shelters WHERE location IS NOT NULL";
const open = "SELECT CAST(id AS text) FROM campaigns WHERE status IN ('published', 'in_review')";
const ids = (query: string) => JSON.stringify(sql(query).map(([id]) => id));
const added = "CAST(id AS text) NOT IN (SELECT jsonb_array_elements_text(CAST(:ids AS jsonb)))";

/**
 * The consoleErrors test for the B-66 specs in db/ (the donations project). After each test, the shelters that the test
 * approved wait for review again, the shelters that it gave a place have no place, and the campaigns that it sent or
 * published are rejected. Then the map and the public lists of the later specs show only the data from before the
 * test. The ids from before the test do not change.
 */
export const test = base.extend<{ restore: void }>({
  restore: [async ({}, use) => {
    const before = { approved: ids(approved), placed: ids(placed), campaigns: ids(open) };
    await use();
    sql(`UPDATE shelters SET review_status = 'waiting_for_review' WHERE review_status = 'approved' AND ${added}`, { ids: before.approved });
    sql(`UPDATE shelters SET location = NULL WHERE location IS NOT NULL AND ${added}`, { ids: before.placed });
    sql(`UPDATE campaigns SET status = 'rejected' WHERE status IN ('published', 'in_review') AND ${added}`, { ids: before.campaigns });
  }, { auto: true }],
});
