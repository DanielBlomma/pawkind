import type { Page } from "@playwright/test";

import { seedDemo } from "./demoStore";

/** A 1×1 PNG photo as a data URL, as the form keeps it. */
const photo =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

export const createdAt = "2026-12-17T08:00:00.000Z";
export const draftId = "draft-page-test";
export const publishedId = "published-page-test";

const facts = { animalName: "Luna", species: "cat", age: "3 years", careNeed: "Eye surgery", target: 1500, evidenceName: "vet.pdf", photo };
export const lunaParts = { title: "A clear eye for Luna", story: "Luna sleeps in the sun.", need: "The eye surgery bill." };

/**
 * A Draft and a published new campaign in the demo store before each page load. With a key, a Draft in the tab of a
 * logged-in shelter that waits for review: "pawkind-new-campaigns-" with its id (ownDraftsKey).
 */
export async function saveNewCampaigns(page: Page, key?: string) {
  if (!key) return seedDemo(page, [{ id: draftId, ...facts, createdAt, status: "draft" }, { id: publishedId, ...facts, createdAt, parts: lunaParts, status: "published" }]);
  const list = JSON.stringify([{ id: draftId, ...facts }]);
  await page.addInitScript(([key, value]) => sessionStorage.setItem(key, value), [key, list] as const);
}
