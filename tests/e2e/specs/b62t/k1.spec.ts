import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { texts } from "../b19/login";
import { picture, widths } from "../b19t/steps";
import { newShelter, signupForm, submitSignup } from "../b62/signup";
import { review, waitingIdOf } from "./review";

const t = texts.en.Shelter;

/** B-62 K1: sign-up, then the own empty dashboard with Waiting for review in words. */
for (const width of widths) {
  test(`${width}: sign-up, then the empty dashboard`, async ({ page }) => {
    const main = page.getByRole("main");
    const shelter = { ...newShelter(), password: "twelve chars" }; // 12: the minimum.
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/en/shelters");
    await main.getByRole("link", { name: texts.en.ShelterStart.signUp }).click();
    const form = signupForm(page);
    await expect(form.submit).toBeEnabled();
    await submitSignup(form, shelter);

    await expect(page).toHaveURL("/en/shelters");
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.title);
    await expect(main.getByText(shelter.name, { exact: true })).toBeVisible();
    await expect(main.getByText(t.loggedInAs.replace("{email}", shelter.email))).toBeVisible();
    const status = main.getByRole("status").filter({ hasText: t.waiting });
    await expect(status).toContainText(t.waitingText);
    await expect(main.locator("li, table")).toHaveCount(0);
    await expect(main.getByText(t.demoLabel, { exact: true })).toHaveCount(0);
    const [cookie] = (await page.context().cookies()).filter((c) => c.name === "pawkind_session");
    expect(cookie.httpOnly).toBe(true);
    await picture(page, `k1-${width}`);

    // After the approve command, the status goes.
    review("approve", "--shelter", waitingIdOf(shelter.email));
    await page.reload();
    await expect(main.getByText(shelter.name, { exact: true })).toBeVisible();
    await expect(main.getByText(t.waiting)).toHaveCount(0);
  });
}
