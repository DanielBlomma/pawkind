import { expect } from "@playwright/test";

import { expectSeen, tablePhoto } from "../b122t/see";
import { locales, pdf, stepText } from "../b12t";
import { shots, writeShots } from "../b144t/shots";
import { test } from "../consoleErrors";
import { select } from "./clock";
import { expectNoTips, expectPhotoAndTips, openForm, toStep3 } from "./parts";

/** Files that the browser cannot read as a photo. The first has the type of a photo. */
const files = [
  { name: "broken.jpg", mimeType: "image/jpeg", buffer: Buffer.from("This is not a photo.") },
  { name: "empty.jpg", mimeType: "image/jpeg", buffer: Buffer.alloc(0) },
  pdf,
];

for (const locale of locales) {
  for (const file of files) {
    test(`${locale}: K4 ${file.name} gives a short note and no tips, and a good photo then works`, async ({ page }) => {
      const parts = await openForm(page, locale);
      const { f, s } = parts;
      const note = s.main.locator("form").getByText(f.t.errors.photoType, { exact: true });
      await select(parts, tablePhoto("p4-blur.jpg"), "tips");
      await expectPhotoAndTips(parts, "p4-blur.jpg");
      await select(parts, file, "note");
      await expectSeen(note);
      await expect(s.input).toHaveAccessibleDescription(new RegExp(f.t.errors.photoType));
      await expect(s.busy).toHaveCount(0);
      await expectNoTips(parts);
      const pictures = await shots(s, note);
      // The photo is required, as before the change: Continue keeps step 1 and the note.
      await s.next.click();
      await expect(s.main.locator("h1")).toContainText(stepText(locale, 1));
      await expectSeen(note);
      await expectNoTips(parts);
      await select(parts, tablePhoto("p5-cage.jpg"), "tips");
      await expectPhotoAndTips(parts, "p5-cage.jpg");
      await expect(note).toHaveCount(0);
      await toStep3(parts);
      if (file.name === "broken.jpg") writeShots(locale === "en" ? "k4" : "k4-ms", pictures);
    });
  }
}
