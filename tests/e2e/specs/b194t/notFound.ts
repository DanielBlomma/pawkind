import { expect, type Page } from "@playwright/test";

import type { Loc } from "../b19/login";
import { expectSeen } from "../b158t/seen";
import { heading } from "./steps";

/** The donate, review and receipt addresses of a campaign, and its sponsor page. */
export const donateSteps = ["donate", "donate/review?amount=20", "donate/receipt?ref=SIM-NONE-NONE"];
export const allSteps = [...donateSteps, "sponsor"];

/** Each address is a real 404 page: the status, the heading that a user sees, and the language of the page. */
export async function expectNotFound(page: Page, locale: Loc, id: string, steps: string[]) {
  for (const step of steps) {
    const answer = await page.goto(`/${locale}/campaigns/${id}/${step}`);
    expect(answer?.status(), step).toBe(404);
    await expect(heading(page), step).toHaveText({ en: "Campaign not found", ms: "Kempen tidak ditemui" }[locale]);
    await expectSeen(heading(page));
    await expect(page.locator("html"), step).toHaveAttribute("lang", locale);
  }
}
