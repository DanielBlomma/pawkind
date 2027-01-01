import { expect } from "@playwright/test";

import { expectSeen } from "../../axeStates/seen";
import { sql } from "../../b28/db";
import { expectLabel, views } from "../look";
import { test } from "../member";
import { modelApi, read } from "../modelApi";

// B-237: a seed campaign has no revision, thus no age. Its card and its page still show, with the label of the mean age.
type Seed = { id: string; animal: { species: string } };
for (const { width, locale } of views) {
  test(`/${locale} at ${width}: each seed campaign shows, with the label only for a dog`, async ({ page, ages }) => {
    await page.setViewportSize({ width, height: 900 });
    const all: Seed[] = await read(page.request, `${modelApi}/campaigns`);
    const seed = all.filter(({ id }) => !ages.campaigns.some((campaign) => campaign.id === id));
    const withRevision = "SELECT c.slug FROM campaigns c JOIN campaign_revisions r ON r.campaign_id = c.id WHERE c.slug = ANY(string_to_array(:slugs, ','))";
    expect(sql(withRevision, { slugs: seed.map(({ id }) => id).join() })).toEqual([]);
    expect(seed).toHaveLength(8);
    for (const { id, animal } of seed) {
      expect((await page.goto(`/${locale}/campaigns/${id}`))?.status(), id).toBe(200);
      await expectSeen(page.getByRole("heading", { level: 1 }));
      await expectLabel(page.getByRole("main"), locale, animal.species === "dog", id);
    }
  });
}
