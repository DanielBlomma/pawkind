import type { Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";

/** The card of the demo campaign Luna on the demo shelter dashboard: its heading has the animal name. */
export const lunaCard = (page: Page) =>
  page.getByRole("main").getByRole("listitem").filter({ has: page.getByRole("heading", { level: 3, name: /Luna/ }) });

export const resetButton = (page: Page, locale: Loc) =>
  page.getByRole("main").getByRole("button", { name: texts[locale].Shelter.reset });

/** The demo update of Milo on the dashboard. */
export const updateOnDashboard = (page: Page, text: string) => page.getByRole("main").getByText(text, { exact: true });

/** The demo moderator queue comes in plan-b181 T2: until then the test writes its decision. */
export async function rejectAll(page: Page, reason: string) {
  await page.evaluate((text) => {
    const data = JSON.parse(localStorage.getItem("pawkind-demo") ?? "{}");
    for (const item of data.campaigns) Object.assign(item, { status: "rejected", reason: text, reasonLocale: "en" });
    localStorage.setItem("pawkind-demo", JSON.stringify(data));
  }, reason);
  await page.reload();
}
