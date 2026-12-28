import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { expectSeen } from "../b158t/seen";
import { main } from "../b195t/list";
import { startGate } from "../donate/b21t/gate";
import { openDashboard } from "./steps";

/** The sponsor has these campaigns, and the API does not answer when the dashboard loads again. */
export async function reloadDown(page: Page, locale: Loc, names: string[]) {
  const gate = await startGate();
  try {
    await openDashboard(page, locale, names);
  } finally {
    await gate.stop();
  }
  await page.reload();
  const error = main(page).getByText(texts[locale].Browse.loadError);
  const title = page.getByRole("heading", { level: 1 });
  await expect(title).toHaveText(texts[locale].Sponsors.dashboardTitle);
  await expectSeen(title);
  await expectSeen(error);
  await expect(main(page).locator(".sponsor-list, h2, [lang]")).toHaveCount(0);
}
