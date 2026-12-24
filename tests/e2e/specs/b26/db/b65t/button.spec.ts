import { locales } from "../../../b19/login";
import { widths } from "../../../b19t/steps";
import { draftPreview } from "../../../b64t/flow";
import { test } from "../../../consoleErrors";
import { expectNoApprove } from "./checks";
import { rejectedShelter } from "./setup";

/** B-65 K3: the preview of a rejected shelter has no Approve and publish button (also true before B-65). */
for (const width of widths) for (const locale of locales) {
  test(`b65t ${locale}, ${width}: a rejected shelter has no Approve and publish button`, async ({ page, request }) => {
    await page.setViewportSize({ width, height: 900 });
    await rejectedShelter(page, request, locale, "The registration number is not valid.");
    await draftPreview(page, locale);
    await expectNoApprove(page);
  });
}
