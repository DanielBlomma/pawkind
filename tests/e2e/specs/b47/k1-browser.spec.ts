import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { seriousAxeIssues } from "../axeSteps";
import { takePictures } from "../proofSteps";
import { locales, messages, otherLocale, suffixOf } from "./steps";

test.use({ document404: true });

for (const locale of locales) {
  const t = messages[locale];
  test(`K1 /${locale}/campaigns/%ZZ in the browser shows the campaign 404 page in ${locale}, with no axe issue`, async ({
    page,
  }) => {
    const path = `/${locale}/campaigns/%ZZ`;
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await page.waitForLoadState("networkidle");
    expect(new URL(page.url()).pathname).toBe(path);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page).toHaveTitle(`${t.Campaign.notFoundTitle} – ${t.Metadata.title}`);
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.Campaign.notFoundTitle);
    await expect(main.getByText(t.Campaign.notFoundText, { exact: true })).toBeVisible();
    await expect(main).not.toContainText(messages[otherLocale[locale]].Campaign.notFoundTitle);
    const link = main.getByRole("link", { name: t.Campaign.notFoundLink });
    await expect(link).toHaveAttribute("href", `/${locale}`);
    expect(await seriousAxeIssues(page)).toEqual([]);
    await takePictures(page, `k1${suffixOf(locale)}`);
    await link.click();
    await expect(page).toHaveURL(`/${locale}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.Browse.title.replace(/<\/?accent>/g, ""));
  });
}
