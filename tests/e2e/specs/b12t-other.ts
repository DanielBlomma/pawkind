import { expect, type Browser } from "@playwright/test";

import { dashboardCampaigns as demo } from "../../../apps/web/lib/shelterDashboard";
import { texts, type Loc } from "./b12t";
import { readDemo } from "./demoStore";

/** Another browser opens the demo shelter dashboard: no demo data and no new Draft, after the hydration. */
export async function expectOtherBrowserEmpty(browser: Browser, baseURL: string | undefined, locale: Loc, draft: string) {
  const other = await (await browser.newContext({ baseURL })).newPage();
  await other.goto(`/${locale}/shelters/demo`);
  // The page reads the demo store after the hydration, when Reset demo is enabled.
  await expect(other.getByRole("main").getByRole("button", { name: texts[locale].Shelter.reset })).toBeEnabled();
  expect(await readDemo(other)).toEqual({ campaigns: [], updates: [] });
  await expect(other.getByRole("main").locator("li")).toHaveCount(demo.length);
  await expect(other.getByText(draft)).toHaveCount(0);
  await other.context().close();
}
