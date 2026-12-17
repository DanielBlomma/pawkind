import { expect, test } from "@playwright/test";

import { locales, noConsoleErrors, stepText, texts } from "./b12t";
import { fillSteps } from "./b12t-flow";
import { proof } from "./b12t-proof";

// B-12 K3: evidence that is not a photo or a PDF gives a clear error at the field, and step 2 stays.
for (const locale of locales) {
  test(`${locale}: K3 a text file as evidence gives a clear error`, async ({ page }) => {
    const done = noConsoleErrors(page);
    const t = texts[locale].NewCampaign;
    const main = page.getByRole("main");
    const evidence = main.getByLabel(t.evidenceLabel);
    await fillSteps(page, locale);
    await evidence.setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("x") });
    await main.getByRole("button", { name: t.continue }).click();
    await expect(main.locator(".new-campaign-summary")).toBeFocused();
    await expect(main.getByRole("alert").getByRole("link")).toHaveText([t.errors.evidence.type]);
    await expect(evidence).toHaveAccessibleDescription(new RegExp(t.errors.evidence.type));
    await expect(evidence).toHaveAttribute("aria-invalid", "true");
    // The step does not say that it keeps the file that it does not accept, the same as the photo step.
    await expect(main.getByText(t.selectedFile.replace("{name}", "notes.txt"))).toHaveCount(0);
    await expect(main.getByRole("heading", { level: 1 })).toContainText(stepText(locale, 2));
    await proof(page, `k3-${locale}-evidence`);
    done();
  });
}
