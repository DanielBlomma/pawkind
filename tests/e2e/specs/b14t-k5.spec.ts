import { expect, test } from "@playwright/test";

import { card, published } from "./b14";
import { locales, main, milo, noConsoleErrors, proof, publish, texts, toPreview, updateWith } from "./b14t";
import { axeEachTheme } from "./b14t-axe";
import { saveSettings, settingModes } from "./pages";

// B-14 K5: axe finds no critical or serious issue on the dashboard, the photo error, the preview and the campaign page.
const notPhoto = { name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("Not a photo") };

for (const locale of locales) {
  for (const mode of settingModes) {
    test(`${locale}: the update pages have no critical or serious axe issue in each theme (${mode.name})`, async ({ page }) => {
      const check = noConsoleErrors(page);
      const t = texts[locale];
      const text = `No photo (${locale})`;
      await saveSettings(page, mode.storage);
      await page.goto(`/${locale}/shelters/demo`);
      const cards = published.map((c) => card(page, c.name[locale]).getByRole("link", { name: t.Shelter.writeUpdate }));
      await axeEachTheme(page, [...cards, main(page).getByRole("table").first()]);
      await page.goto(`/${locale}${milo.update}`);
      await main(page).getByLabel(t.Update.photoLabel).setInputFiles(notPhoto);
      const error = main(page).locator("#nc-photo-error").getByText(t.NewCampaign.errors.photoType);
      await axeEachTheme(page, [error, main(page).getByLabel(t.Update.textLabel)]);
      if (mode.name === "standard") await proof(page, locale === "en" ? "k5" : "k5-ms");
      await toPreview(page, locale, text);
      await axeEachTheme(page, [updateWith(page, text), main(page).getByRole("button", { name: t.Update.publish })]);
      await publish(page, locale);
      await axeEachTheme(page, [updateWith(page, text).locator("time")]);
      await expect(updateWith(page, text).locator("img")).toHaveCount(0);
      check();
    });
  }
}
