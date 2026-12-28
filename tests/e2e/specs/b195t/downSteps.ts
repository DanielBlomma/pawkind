import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { expectSeen } from "../b158t/seen";
import { startGate } from "../donate/b21t/gate";
import { main } from "./list";

/** The alert of Confirm when the API does not answer. */
export async function expectStopped(page: Page, locale: Loc) {
  await expect(main(page).getByRole("alert")).toHaveText(texts[locale].Sponsors.apiUnavailable);
  await expectSeen(main(page).getByRole("alert"));
}

/** The review shows the load error. The API starts, and Try again keeps the URL. It gives the gate, or stops it when a step fails. */
export async function tryAgain(page: Page, locale: Loc) {
  const t = texts[locale].Campaign;
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.loadErrorTitle);
  await expect(main(page).locator(".donate-summary")).toHaveCount(0);
  const url = page.url();
  const gate = await startGate();
  try {
    await main(page).getByRole("link", { name: t.tryAgain }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(texts[locale].Sponsors.reviewTitle);
    expect(page.url()).toBe(url);
    return gate;
  } catch (error) {
    await gate.stop();
    throw error;
  }
}
