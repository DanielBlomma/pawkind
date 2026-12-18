import { expect } from "@playwright/test";

import { shelterCampaigns } from "../../../../apps/web/lib/shelterDashboard";
import { seriousAxeTargets } from "../axeSteps";
import { test } from "../consoleErrors";
import { makeMember } from "./accounts";
import { locales, logIn, texts } from "./login";

/** B-19: after login, a member sees the dashboard of its own shelter only, and can log out. */
for (const locale of locales) {
  test(`${locale}: a member of Selangor Stray Care sees its own dashboard, then logs out`, async ({ page }) => {
    const t = texts[locale];
    const main = page.getByRole("main");
    const account = makeMember("selangor-stray-care");
    await logIn(page, account, locale);
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.Shelter.title);
    await expect(main.getByText("Selangor Stray Care, Selangor", { exact: true })).toBeVisible();
    await expect(main.getByText(t.Shelter.loggedInAs.replace("{email}", account.email))).toBeVisible();
    await expect(main.getByText(t.Shelter.noLogin)).toHaveCount(0);
    const titles = shelterCampaigns("selangor-stray-care").map((campaign) => campaign.name[locale]);
    await expect(main.locator("li h3")).toHaveText(titles);
    // One table of API donations on each published card.
    await expect(main.locator("li table")).toHaveCount(titles.length);
    await expect(main.getByRole("link", { name: t.Shelter.writeUpdate }).first()).toHaveAttribute("href", /\?dashboard=own$/);
    expect(await seriousAxeTargets(page)).toEqual([]);

    await page.goto(`/${locale}/shelters/login`);
    await expect(page).toHaveURL(`/${locale}/shelters`);

    await main.getByRole("button", { name: t.Shelter.logOut }).click();
    await expect(main.getByRole("link", { name: t.ShelterStart.logIn })).toBeVisible();
    await expect(page).toHaveURL(`/${locale}/shelters`);
    expect((await page.context().cookies()).map((cookie) => cookie.name)).not.toContain("pawkind_session");
  });
}
