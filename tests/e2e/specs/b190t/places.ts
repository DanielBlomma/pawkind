import type { Page } from "@playwright/test";

import { sponsor } from "../sponsorDashboardSteps";

const cream = { track: "#ECE5D6", fill: "#0B2A20" };
const grey = { track: "#E0E0E0", fill: "#000000" };
const open = (path: string) => async (page: Page) => void (await page.goto(path));
/** The other bars of the app, with the campaign Milo (24 %). The tests of B-200 have the bars of the map card. */
export const places = [
  { name: "Discover", go: open("/en"), item: '.discover-list [data-campaign="milo-vaccines"]', bar: ".card-bar", colours: cream, contrast: grey },
  { name: "the campaign page", go: open("/en/campaigns/milo-vaccines"), item: "main", bar: ".campaign-bar", colours: cream, contrast: grey },
  { name: "the sponsor list", go: open("/en/sponsors"), item: ".browse-card:has-text('Vaccines for Milo')", bar: ".campaign-bar", colours: cream, contrast: grey },
  { name: "the sponsor dashboard", go: dashboard, item: ".browse-card:has-text('Vaccines for Milo')", bar: ".campaign-bar", colours: cream, contrast: grey },
];

async function dashboard(page: Page) {
  await sponsor(page, "en", "milo-vaccines", 500);
  await page.goto("/en/sponsors/dashboard");
}
