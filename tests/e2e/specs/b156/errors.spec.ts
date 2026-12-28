import { expect } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";
import { locales } from "../b12t";
import { fillSteps } from "../b12t-flow";
import { proof } from "../b12t-proof";
import { test } from "../consoleErrors";
import { pdfBytes } from "../pdfFile";
import { evidenceOf } from "./steps";

const large = Buffer.concat([pdfBytes(), Buffer.alloc(5 * 1024 * 1024)]);
const files = {
  type: { name: "cat.gif", mimeType: "image/gif", buffer: Buffer.from("GIF89a") },
  size: { name: "large.pdf", mimeType: "application/pdf", buffer: large },
  empty: { name: "empty.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(0) },
};

/** B-156: the form gives the permitted types and the size for a file that the API cannot keep. */
for (const locale of locales) {
  test(`${locale}: a wrong type, a large file and an empty file each give their error, and step 2 stays`, async ({ page }) => {
    await fillSteps(page, locale);
    const { t, main, field, errors } = evidenceOf(page, locale);
    await expect(field).toHaveAttribute("accept", "image/jpeg,image/png,image/webp,application/pdf");
    for (const [name, file] of Object.entries(files)) {
      const error = errors[name as keyof typeof files];
      expect(error).toMatch(/JPEG, PNG, WebP (or|atau) PDF.* 5 MB/);
      await field.setInputFiles(file);
      await main.getByRole("button", { name: t.NewCampaign.continue }).click();
      await expect(main.getByRole("alert").getByRole("link")).toHaveText([error]);
      await expectSeen(main.locator("#nc-evidence-error"));
      await expect(field).toHaveAccessibleDescription(new RegExp(error));
      if (name === "size") await proof(page, `k1-size-${locale}`);
    }
  });
}
