import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { texts } from "../b19/login";
import { checkPage, paste, picture, tabTo, widths } from "../b19t/steps";
import { newShelter, signupForm } from "../b62/signup";

const t = texts.en;
test.use({ permissions: ["clipboard-read", "clipboard-write"] });

/** B-62 K6: keyboard only, at 150 ms for each key, and a pasted password: less than one minute. */
for (const width of widths) {
  test(`${width}: a keyboard-only sign-up with a pasted password takes less than 60 s`, async ({ page }) => {
    test.setTimeout(120_000);
    const main = page.getByRole("main");
    const shelter = newShelter();
    const type = (text: string) => page.keyboard.type(text, { delay: 150 });
    await page.setViewportSize({ width, height: 900 });
    const start = Date.now();
    await page.goto("/en/shelters");
    await tabTo(page, main.getByRole("link", { name: t.ShelterStart.signUp }));
    await page.keyboard.press("Enter");
    const form = signupForm(page);
    await expect(form.submit).toBeEnabled();
    await tabTo(page, form.name);
    await type(shelter.name);
    await page.keyboard.press("Tab");
    await type(shelter.email);
    await page.keyboard.press("Tab");
    await paste(page, shelter.password);
    await expect(form.name).toHaveValue(shelter.name);
    await expect(form.email).toHaveValue(shelter.email);
    await expect(form.password).toHaveValue(shelter.password);
    await checkPage(page);
    await picture(page, `k6-${width}`);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/en/shelters");
    await expect(main.getByText(t.Shelter.waiting)).toBeVisible();
    const seconds = (Date.now() - start) / 1000;
    console.log(`K6 ${width}: keyboard-only sign-up in ${seconds.toFixed(1)} s`);
    expect(seconds).toBeLessThan(60);
  });
}
