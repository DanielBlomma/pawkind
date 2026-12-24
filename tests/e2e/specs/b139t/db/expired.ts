import { expect, type Locator, type Page } from "@playwright/test";

import { texts } from "../kit";
import { deadline, expire } from "./job";

/**
 * On the en dashboard: opens the kit of the held job, sees the wait, lets the deadline of the job pass, and sees the
 * error. Gives the id of the job row.
 */
export async function openExpired(page: Page, kit: Locator, id: string) {
  const state = kit.locator(".share-kit-state");
  await page.goto("/en/shelters");
  await kit.locator("summary").click();
  await expect(state).toHaveText(texts.en.ShareKit.wait);
  // The first read adds the job: wait for its one queued row with a deadline in the future.
  await expect.poll(() => deadline(id), { timeout: 15_000 }).toEqual([[expect.any(String), "queued", false]]);
  const [[row]] = deadline(id);
  expire(id);
  await expect(state).toHaveText(texts.en.ShareKit.error, { timeout: 15_000 });
  await expect(kit.getByRole("button", { name: texts.en.ShareKit.tryAgain })).toBeVisible();
  return row;
}

/** On the ms dashboard: a new normal read of the expired job (no retry) shows the error and Try again again. */
export async function reopenExpired(page: Page, kit: Locator) {
  const t = texts.ms.ShareKit;
  await page.goto("/ms/shelters");
  await kit.locator("summary").click();
  await expect(kit.locator(".share-kit-state")).toHaveText(t.error, { timeout: 15_000 });
  await expect(kit.getByRole("button", { name: t.tryAgain })).toBeVisible();
}
