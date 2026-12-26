import { expect } from "@playwright/test";

import { tablePhoto } from "../b122t/see";
import { locales, stepText } from "../b12t";
import { shots, writeShots } from "../b144t/shots";
import { test } from "../consoleErrors";
import { expectTips, step1 } from "./step1";

const broken = { name: "x.jpg", mimeType: "image/jpeg", buffer: Buffer.from("This is not a photo.") };

for (const locale of locales) {
  test(`${locale}: K4 a photo that the browser cannot read gives a short note, and a new photo then works`, async ({ page }) => {
    const s = step1(page, locale);
    await page.goto(`/${locale}/shelters/new`);
    await s.input.setInputFiles(tablePhoto("p4-blur.jpg"));
    await expectTips(s, "p4-blur.jpg");
    await s.input.setInputFiles(broken);
    await expect(s.input).toHaveAccessibleDescription(new RegExp(s.t.NewCampaign.errors.photoType));
    await expect(s.live).toHaveText("");
    await expect(s.preview).toHaveCount(0);
    const pictures = await shots(s, s.main.getByText(s.t.NewCampaign.errors.photoType).last());
    await s.input.setInputFiles(tablePhoto("p5-cage.jpg"));
    await expectTips(s, "p5-cage.jpg");
    await expect(s.main.getByRole("alert")).toHaveCount(0);
    await s.next.click();
    await expect(s.main.locator("h1")).toContainText(stepText(locale, 2));
    writeShots(locale === "en" ? "k4" : "k4-ms", pictures);
  });
}
