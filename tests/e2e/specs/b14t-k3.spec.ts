import { expect, test } from "@playwright/test";

import { fillSteps } from "./b12t-flow";
import { expectDonations, published } from "./b14";
import { locales, main, milo, proof, texts, toPreview } from "./b14t";
import { controls, expected } from "./b14t-k3";

// B-14 K3: no shelter page has a control for the raised amount. Each page has only the controls that it needs.
for (const locale of locales) {
  test(`${locale}: each shelter page has only its own controls, and none for the raised amount`, async ({ page }) => {
    const want = expected(locale);
    const seen: Record<string, string[]> = {};
    await page.goto(`/${locale}/shelters/demo`);
    seen.dashboard = await controls(page);
    await page.goto(`/${locale}/shelters/new`);
    seen.step1 = await controls(page);
    await fillSteps(page, locale);
    seen.step2 = await controls(page);
    await main(page).getByRole("button", { name: texts[locale].NewCampaign.continue }).click();
    await expect(main(page).getByRole("button", { name: texts[locale].NewCampaign.save })).toBeVisible();
    seen.step3 = await controls(page);
    await main(page).getByRole("button", { name: texts[locale].NewCampaign.save }).click();
    await expect(page).toHaveURL(`/${locale}/shelters/demo`);
    expect(await controls(page), "dashboard with a new Draft").toEqual([]);
    await page.goto(`/${locale}${milo.update}`);
    seen.write = await controls(page);
    await toPreview(page, locale, "Text");
    seen.preview = await controls(page);
    expect(seen).toEqual(want);
    await page.goto(`/${locale}/shelters/demo`);
    await expectDonations(page, locale);
    await expect(main(page).locator("li table")).toHaveCount(published.length);
    await proof(page, locale === "en" ? "k3" : "k3-ms");
  });
}
