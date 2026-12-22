import { readFileSync } from "node:fs";

import { expect, type APIRequestContext, type Page } from "@playwright/test";

/** The API of the e2e run: the port after the web app (playwright.config.ts). */
export const apiURL = `http://127.0.0.1:${Number(process.env.E2E_PORT_BASE ?? 11000) + 1}`;

type Seed = { campaigns: { slug: string; status: string }[] };
const file = new URL("../../../../services/api/app/seed/demo_fixtures.json", import.meta.url);
const seed = JSON.parse(readFileSync(file, "utf-8")) as Seed;

/** The slugs of the seed, in the seed sequence. */
export const publishedSlugs = seed.campaigns.filter((c) => c.status === "published").map((c) => c.slug);
export const hiddenSlugs = seed.campaigns.filter((c) => c.status !== "published").map((c) => c.slug);

export type ApiCampaign = {
  id: string;
  name: Record<string, string>;
  purpose: Record<string, string>;
  animal: { name: string };
  shelter: { name: string; location: string };
};

/** GET /campaigns of the API with these parameters. */
export async function apiList(request: APIRequestContext, params: Record<string, string>) {
  const response = await request.get(`${apiURL}/campaigns`, { params });
  expect(response.status()).toBe(200);
  return (await response.json()) as ApiCampaign[];
}

/** The campaign slugs of the browse cards, in the sequence of the page. */
export function pageSlugs(page: Page) {
  return page
    .locator(".browse-list .browse-link")
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")?.split("/").pop()));
}
