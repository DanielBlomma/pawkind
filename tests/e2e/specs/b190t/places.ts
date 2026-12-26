import type { Page } from "@playwright/test";

import { sponsor } from "../sponsorDashboardSteps";

const cream = { track: "#ECE5D6", fill: "#0B2A20" };
const grey = { track: "#E0E0E0", fill: "#000000" };
const open = (path: string) => async (page: Page) => void (await page.goto(path));
/** The other bars of the app, with the campaign Milo (24 %). The map card has no high-contrast check here. */
export const places = [
  { name: "Discover", go: open("/en"), item: '.discover-list [data-campaign="milo-vaccines"]', bar: ".card-bar", colours: cream, contrast: grey },
  { name: "the campaign page", go: open("/en/campaigns/milo-vaccines"), item: "main", bar: ".campaign-bar", colours: cream, contrast: grey },
  { name: "the sponsor list", go: open("/en/sponsors"), item: ".browse-card:has-text('Vaccines for Milo')", bar: ".campaign-bar", colours: cream, contrast: grey },
  { name: "the sponsor dashboard", go: dashboard, item: ".browse-card:has-text('Vaccines for Milo')", bar: ".campaign-bar", colours: cream, contrast: grey },
  { name: "the map card", go: selectKl, item: ".map-entry:has-text('Vaccines for Milo')", bar: ".map-entry-bar", colours: { track: "#2C4E3F", fill: "#E3A93B" } },
];

async function dashboard(page: Page) {
  await sponsor(page, "en", "milo-vaccines", 500);
  await page.goto("/en/sponsors/dashboard");
}

async function selectKl(page: Page) {
  await page.goto("/en", { waitUntil: "networkidle" });
  await page.locator('#map li[data-shelter="paws-haven-kl"] .map-row').click();
}
