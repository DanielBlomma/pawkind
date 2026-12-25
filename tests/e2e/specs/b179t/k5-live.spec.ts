import { expect } from "@playwright/test";

import { tablePhoto } from "../b122t/see";
import { approved } from "../b122t/tips";
import { locales, pdf, texts } from "../b12t";
import { fill } from "../b12-new-helpers";
import { test } from "../consoleErrors";
import { expectNoTips, expectPhotoAndTips, openForm } from "./parts";
import { recordLive, said } from "./said";

// K5: one live region from the page load gets the three tips in their sequence as one text, one time for each photo.
for (const locale of locales) {
  test(`${locale}: K5 a screen reader gets the tips one time for each photo, also after a failure`, async ({ page }) => {
    const parts = await openForm(page, locale);
    const { s } = parts;
    const text = (name: string) => fill(texts[locale].PhotoTips.announce, { name, tips: approved[locale].join(" ") });
    await expect(s.live).toHaveAttribute("aria-atomic", "true");
    await recordLive(page);
    await s.input.setInputFiles(tablePhoto("p4-blur.jpg"));
    await expectPhotoAndTips(parts, "p4-blur.jpg");
    // The accessibility tree has the text: no parent hides it from a screen reader.
    expect(await s.main.ariaSnapshot()).toContain(text("p4-blur.jpg"));
    await s.input.setInputFiles(tablePhoto("p5-cage.jpg"));
    await expectPhotoAndTips(parts, "p5-cage.jpg");
    await s.input.setInputFiles(pdf);
    await expect(s.main.getByRole("alert").first()).toContainText(s.t.NewCampaign.errors.photoType);
    await expectNoTips(parts);
    await s.input.setInputFiles(tablePhoto("p5-cage.jpg"));
    await expectPhotoAndTips(parts, "p5-cage.jpg");
    const [first, second] = [text("p4-blur.jpg"), text("p5-cage.jpg")];
    expect(await said(page)).toEqual([first, "", second, "", second]);
  });
}
