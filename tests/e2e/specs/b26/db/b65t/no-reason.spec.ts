import { texts, locales } from "../../../b19/login";
import { checkPage, picture, widths } from "../../../b19t/steps";
import { draftPreview, openPreview } from "../../../b64t/flow";
import { test } from "../../../consoleErrors";
import { expectNoApprove, expectNoWaiting } from "./checks";
import { expectRejected } from "./rejected";
import { rejectedShelter } from "./setup";

/** B-65 edge case: a rejected shelter with no reason sees the rejected status and no empty reason line. */
for (const width of widths) for (const locale of locales) {
  test(`b65t ${locale}, ${width}: the preview of a rejected shelter with no reason`, async ({ page, request }) => {
    test.setTimeout(180_000); // Soft checks wait 5 s each when they fail; the test must reach all of them.
    await page.setViewportSize({ width, height: 900 });
    await rejectedShelter(page, request, locale, null);
    await draftPreview(page, locale);
    await expectRejected(page, locale, null);
    await expectNoWaiting(page);
    await expectNoApprove(page);
    await checkPage(page);
    if (locale === "en") await picture(page, `k3-${width}`);

    await page.getByRole("main").getByRole("button", { name: texts[locale].DraftEditor.backToEdit }).click();
    await openPreview(page, locale);
    await expectRejected(page, locale, null);
    await expectNoWaiting(page);
    await expectNoApprove(page);
  });
}
