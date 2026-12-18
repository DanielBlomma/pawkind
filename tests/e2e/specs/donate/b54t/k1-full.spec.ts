import { expect } from "@playwright/test";

import { proof } from "../../b12t-proof";
import { test } from "../../consoleErrors";
import { apiCampaign, apiCampaigns, sen, shown } from "./api";
import { donate } from "./donate";
import { dashboardCard, sponsor, sponsorCard } from "./sponsor";

// Criterion 1, edge case: a donation makes a campaign reach its target. No other donation spec uses Oyen.
const oyen = "oyen-sterilisation";

test("B-54 k1 /en: a campaign that reaches its target leaves the sponsor page, the dashboard shows the API progress", async ({
  page,
  request,
}) => {
  const before = await apiCampaign(request, oyen);
  const name = before.name.en;
  await sponsor(page, "en", [name], "100");
  const need = sen(before.target - before.raised);
  expect(need).toBeGreaterThanOrEqual(5);
  await donate(page, "en", before, String(need));
  const after = await apiCampaign(request, oyen);
  expect(after.raised).toBe(after.target);

  const open = (await apiCampaigns(request)).filter((c) => c.raised < c.target);
  await page.goto("/en/sponsors");
  await expect(sponsorCard(page, name)).toHaveCount(0);
  await expect(page.getByRole("main").getByRole("checkbox")).toHaveCount(open.length);
  for (const c of open) await expect(sponsorCard(page, c.name.en).locator(".campaign-progress-text")).toHaveText(shown("en", c).progress);
  await proof(page, "k1-full-sponsors");

  await page.goto("/en/sponsors/dashboard");
  await expect(dashboardCard(page, name).locator(".campaign-progress-text")).toHaveText(shown("en", after).progress);
  await proof(page, "k1-full-dashboard");
});
