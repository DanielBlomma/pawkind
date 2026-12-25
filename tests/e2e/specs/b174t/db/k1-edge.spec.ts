import { expect } from "@playwright/test";

import fixtures from "../../../../../services/api/app/seed/demo_fixtures.json" with { type: "json" };
import { sql } from "../../b28/db";
import { dropCampaign, makeCampaign } from "../../b26/db/campaigns";
import { apiPage } from "../../b75/shelter";
import { test } from "../../consoleErrors";
import reset from "../../donate/reset";
import { expectHeroPhoto, openAt } from "./shelterPage";

// B-174 edge cases: a reset with no upload, two resets in sequence, and a photo row of a web file (B-26).
test("K1 edge: two resets with no upload keep each seed shelter photo", async ({ page, request, baseURL }) => {
  for (const item of fixtures.shelters) expect((await apiPage(request, item.slug)).photo).toBe(item.photo);
  for (const round of [1, 2]) {
    reset();
    for (const item of fixtures.shelters) {
      expect((await apiPage(request, item.slug)).photo, `reset ${round}`).toBe(item.photo);
      expect((await request.get(`${baseURL}${item.photo}`)).status(), `reset ${round}`).toBe(200);
      expect(await openAt(page, `/ms/shelter/${item.slug}`, 390, 844)).toEqual([]);
      await expectHeroPhoto(page, item.photo);
    }
  }
});

const rows = (slug: string) =>
  sql("SELECT CAST(m.id AS text), m.uri FROM media_assets m JOIN campaigns c ON c.animal_id = m.animal_id WHERE c.slug = :slug", { slug });

test("K1 edge: the reset keeps a photo row of a web file (B-26)", async () => {
  const { slug } = makeCampaign("published");
  try {
    const before = rows(slug);
    expect(before).toHaveLength(1);
    expect(before[0][1]).toBe("/demo/cat.svg");
    reset();
    expect(rows(slug)).toEqual(before);
  } finally {
    dropCampaign(slug);
  }
});
