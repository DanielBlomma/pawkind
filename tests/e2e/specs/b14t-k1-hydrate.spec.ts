import { expect, test } from "@playwright/test";

import { locales, main, milo, publish, texts, updateWith } from "./b14t";

// B-14 K1 (#2215, convention #322/#331): a shelter that types and pushes Preview before the scripts load must not lose the text.
for (const locale of locales) {
  test(`${locale}: before the scripts load, the update form does not reload the page or lose the text`, async ({ page }) => {
    const t = texts[locale].Update;
    const text = `Early text (${locale})`;
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    await page.route(/\/_next\/static\/chunks\/.*\.js$/, async (route) => {
      await gate;
      await route.continue();
    });
    const documents: string[] = [];
    page.on("request", (request) => request.resourceType() === "document" && documents.push(request.url()));
    await page.goto(`/${locale}${milo.update}`, { waitUntil: "commit" });
    const field = main(page).getByLabel(t.textLabel);
    await expect(field).toBeVisible();
    const button = main(page).getByRole("button", { name: t.preview });
    const typed = await field.isEnabled();
    if (typed) await field.fill(text);
    if (await button.isEnabled()) await button.click({ noWaitAfter: true });
    release();
    await page.waitForLoadState("networkidle");
    // FAIL: a native GET submit loads the page again, or the typed text is lost.
    expect(documents, "no native reload").toHaveLength(1);
    await expect(field).toBeEnabled();
    if (typed) await expect(field).toHaveValue(text);
    // After the scripts load, the flow works.
    await field.fill(text);
    await main(page).getByRole("button", { name: t.preview }).click();
    await publish(page, locale);
    await expect(updateWith(page, text)).toHaveCount(1);
  });
}
