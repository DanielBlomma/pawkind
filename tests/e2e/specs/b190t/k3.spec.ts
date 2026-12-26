import { expect } from "@playwright/test";

import { contrastRatio, minimumRatio } from "../../../../packages/design-system/src/index";
import { test } from "../consoleErrors";
import { proof } from "../proofSteps";
import { hex } from "./picture";
import { ratioOf } from "./ratio";
import { barOf, openShelter, themedViews } from "./shelter";

// B-190 criterion 3 (docs/design.md, rule 4): the drawn fill has 3:1 or more to the drawn track and to the drawn card.
for (const { locale, width, theme } of themedViews) {
  test(`k3 /${locale} ${theme} at ${width}: the fill has 3:1 or more to the track and to the card`, async ({ page, request }) => {
    await openShelter(page, { locale, width, theme });
    const bar = await barOf(page, "milo-vaccines", await ratioOf(request, "milo-vaccines"));
    const row = bar.rows[Math.floor((bar.top + bar.bottom) / 2)];
    // Milo has 24 %: the pixel at 10 % is the fill, the pixel at 60 % is the track, and the first pixel is the card.
    const at = (part: number) => hex(row[Math.floor(bar.left + (bar.right - bar.left) * part)]);
    const measured = { card: hex(row[0]), track: at(0.6), fill: at(0.1) };
    expect(contrastRatio(measured.fill, measured.track), `${measured.fill} on the track ${measured.track}`).toBeGreaterThanOrEqual(minimumRatio.ui);
    expect(contrastRatio(measured.fill, measured.card), `${measured.fill} on the card ${measured.card}`).toBeGreaterThanOrEqual(minimumRatio.ui);
    // The picture has high contrast. The pictures of criterion 1 show the default theme.
    if (locale === "en" && theme === "high-contrast") await proof(page, `k3-${width}`, page.locator("#campaigns .browse-list"));
  });
}
