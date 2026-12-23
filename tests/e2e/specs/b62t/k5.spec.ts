import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, texts } from "../b19/login";
import { checkPage, picture, widths } from "../b19t/steps";

/** B-62 K5: For shelters shows Sign up, Log in, Try the demo shelter and Try as the moderator. The demo needs no login. */
for (const width of widths) for (const locale of locales) {
  test(`${locale}, ${width}: the four choices, and the demo without login`, async ({ page }) => {
    const t = texts[locale];
    const main = page.getByRole("main");
    const start = `/${locale}/shelters`;
    const { signUp, logIn, tryDemo, tryModerator } = t.ShelterStart;
    await page.setViewportSize({ width, height: 900 });
    await page.goto(start);
    await expect(main.getByRole("link")).toHaveText([signUp, logIn, tryDemo, tryModerator]);
    await checkPage(page);
    if (locale === "en") await picture(page, `k5-${width}`);

    await main.getByRole("link", { name: signUp }).click();
    await expect(page).toHaveURL(`${start}/signup`);
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.Signup.title);
    await page.goBack();
    await main.getByRole("link", { name: logIn }).click();
    await expect(page).toHaveURL(`${start}/login`);
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.Login.title);
    await page.goBack();
    await main.getByRole("link", { name: tryDemo }).click();
    await expect(page).toHaveURL(`${start}/demo`);
    await expect(main.getByText(t.Shelter.noLogin)).toBeVisible();
    await expect(main.locator("li table").first()).toBeVisible();
    const cookies = (await page.context().cookies()).map((c) => c.name);
    expect(cookies).not.toContain("pawkind_session");
  });
}
