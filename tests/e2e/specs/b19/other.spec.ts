import { expect } from "@playwright/test";

import { shelterCampaigns } from "../../../../apps/web/lib/shelterDashboard";
import { test } from "../consoleErrors";
import { makeMember } from "./accounts";
import { logIn } from "./login";

const names = (shelter: string) => shelterCampaigns(shelter).map((campaign) => campaign.name.en);

/** B-19: each member sees the campaigns of its own shelter, and no campaign of another shelter. */
test("the dashboard of another member shows only its own campaigns", async ({ page }) => {
  await logIn(page, makeMember("island-animal-rescue"));
  const main = page.getByRole("main");
  await expect(main.getByText("Island Animal Rescue, Penang", { exact: true })).toBeVisible();
  await expect(main.locator("li h3")).toHaveText(names("island-animal-rescue"));
  for (const name of [...names("selangor-stray-care"), ...names("paws-haven-kl")]) {
    await expect(main.getByText(name)).toHaveCount(0);
  }
});
