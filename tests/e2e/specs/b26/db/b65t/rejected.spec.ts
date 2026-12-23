import { expect } from "@playwright/test";

import { locales, texts } from "../../../b19/login";
import { checkPage, picture, widths } from "../../../b19t/steps";
import { draftPreview, openPreview } from "../../../b64t/flow";
import { test } from "../../../consoleErrors";
import { expectNoApprove, expectNoWaiting } from "./checks";
import { expectRejected } from "./rejected";
import { rejectedShelter } from "./setup";

const reason = "The registration number is not valid.";

/** B-65 K1-K3: a rejected shelter saves a draft and opens the preview: the rejected status and the reason. */
for (const width of widths) for (const locale of locales) {
  test(`b65t ${locale}, ${width}: the preview of a rejected shelter, also after Back to edit and a language change`, async ({ page, request }) => {
    const other = locale === "en" ? "ms" : "en";
    test.setTimeout(180_000); // Soft checks wait 5 s each when they fail; the test must reach all of them.
    await page.setViewportSize({ width, height: 900 });
    await rejectedShelter(page, request, locale, reason);
    await draftPreview(page, locale);
    await expectRejected(page, locale, reason);
    await expectNoWaiting(page);
    await expectNoApprove(page);
    await checkPage(page);
    await picture(page, `${locale === "en" ? "k1" : "k2"}-${width}`);

    await page.getByRole("main").getByRole("button", { name: texts[locale].DraftEditor.backToEdit }).click();
    await openPreview(page, locale);
    await expectRejected(page, locale, reason);
    await expectNoWaiting(page);
    await expectNoApprove(page);

    await page.getByRole("banner").getByRole("link", { name: texts[locale].Languages[other] }).click();
    await expect(page).toHaveURL(new RegExp(`^[^?]*/${other}/shelters/drafts/`));
    await openPreview(page, other);
    await expectRejected(page, other, reason);
    await expectNoWaiting(page);
    await expectNoApprove(page);
  });
}
