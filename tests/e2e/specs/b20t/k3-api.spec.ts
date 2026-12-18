import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { apiList, apiURL, hiddenSlugs } from "./api";

// K3: the API never gives the Draft and the In review campaign, also not with a search or a filter.
test("the seed has one Draft and one In review campaign", () => {
  expect(hiddenSlugs).toEqual(["tompok-skin-treatment", "gebu-dental-care"]);
});

const lists: Record<string, string>[] = [{}, { q: "Tompok" }, { q: "Gebu" }, { q: "skin" }, { q: "dental", locale: "ms" }, { species: "cat" }];

test("GET /campaigns has no hidden campaign", async ({ request }) => {
  for (const params of lists) {
    const ids = (await apiList(request, params)).map((campaign) => campaign.id);
    for (const slug of hiddenSlugs) expect(ids, JSON.stringify(params)).not.toContain(slug);
  }
});

test("GET /campaigns/{id} of a hidden campaign gives 404", async ({ request }) => {
  for (const slug of hiddenSlugs) {
    const response = await request.get(`${apiURL}/campaigns/${slug}`);
    expect(response.status(), slug).toBe(404);
    expect(await response.json()).toEqual({ detail: "Campaign not found" });
  }
});
