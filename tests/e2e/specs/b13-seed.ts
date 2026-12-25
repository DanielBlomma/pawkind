import type { Page } from "@playwright/test";

/** A 1×1 PNG photo as a data URL, as the form keeps it. */
const photo =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

export const draftId = "draft-page-test";
export const publishedId = "published-page-test";

const facts = { animalName: "Luna", species: "cat", age: "3 years", careNeed: "Eye surgery", target: 1500, evidenceName: "vet.pdf", photo };
export const lunaParts = { title: "A clear eye for Luna", story: "Luna sleeps in the sun.", need: "The eye surgery bill." };

/**
 * A Draft and a published new campaign in the sessionStorage of the tab before each page load. The key of a logged-in
 * shelter is "pawkind-new-campaigns-" with its id (draftsKey in lib/dashboardScope).
 */
export async function saveNewCampaigns(page: Page, key = "pawkind-new-campaigns") {
  const list = [
    { id: draftId, ...facts },
    { id: publishedId, ...facts, parts: lunaParts, status: "published" },
  ];
  await page.addInitScript(([key, value]) => sessionStorage.setItem(key, value), [key, JSON.stringify(list)] as const);
}
