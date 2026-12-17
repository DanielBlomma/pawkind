import { expect, test } from "@playwright/test";

import { locales, milo, texts } from "./b14u";

// B-14: an empty text shows a clear error at the field. The error summary is an alert and gets the focus.
for (const locale of locales) {
  test(`${locale}: Preview with an empty text shows the error at the field and in the summary`, async ({ page }) => {
    const t = texts[locale].Update;
    const main = page.getByRole("main");
    await page.goto(`/${locale}${milo.update}`);
    await main.getByLabel(t.textLabel).fill("   ");
    await main.getByRole("button", { name: t.preview }).click();
    const alert = main.getByRole("alert");
    await expect(alert.getByRole("link")).toHaveText([t.textRequired]);
    await expect(page.locator(".new-campaign-summary")).toBeFocused();
    const field = main.getByLabel(t.textLabel);
    await expect(field).toHaveAttribute("aria-invalid", "true");
    await expect(field).toHaveAccessibleDescription(new RegExp(t.textRequired));
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.title);
    await alert.getByRole("link").click();
    await expect(field).toBeFocused();
  });
}
