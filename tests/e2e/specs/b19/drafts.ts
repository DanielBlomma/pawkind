import { expect, type Page } from "@playwright/test";

import { photo, texts } from "../b12t";
import { fillFacts } from "../b12t-flow";
import { leaveSaved } from "../b180/saved";

const t = texts.en;
export const luna = "Campaign for Luna";

/** From the dashboard on the screen: New campaign, the 3 steps, and back to the dashboard with the saved draft. */
export async function saveLunaFrom(page: Page) {
  const main = page.getByRole("main");
  await main.getByRole("link", { name: t.NewCampaign.title }).click();
  await main.getByLabel(t.NewCampaign.photoLabel).setInputFiles(await photo(page));
  await expect(main.getByRole("img", { name: t.NewCampaign.photoPreview })).toBeVisible();
  await main.getByRole("button", { name: t.NewCampaign.continue }).click();
  await fillFacts(page, "en");
  await main.getByRole("button", { name: t.NewCampaign.continue }).click();
  await leaveSaved(page, "en");
}

/** The heading of the Luna draft card on the dashboard on the screen. */
export const lunaCard = (page: Page) => page.getByRole("main").getByRole("heading", { level: 3, name: luna });
