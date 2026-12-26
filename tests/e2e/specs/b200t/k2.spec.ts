import { expect } from "@playwright/test";

import { contrastRatio, minimumRatio } from "../../../../packages/design-system/src/index";
import { expectWidth } from "../b190t/bar";
import { expectInside } from "../b190t/inside";
import { each } from "../b190t/picture";
import { views } from "../b190t/shelter";
import { test } from "../consoleErrors";
import { proof } from "../proofSteps";
import { barOf, openDiscover, selectShelter } from "./card";
import { colours } from "./colours";
import { ends } from "./ends";

const theme = "high-contrast";

// B-200 criterion 2: in high contrast, the bar of Putih (0 %) is only the track that Milo (24 %) has after its fill.
for (const { locale, width } of views) {
  test(`k2 /${locale} at ${width}: a campaign with 0 % has an empty bar`, async ({ page, request }) => {
    await openDiscover(page, { locale, width, theme });
    const campaigns = await selectShelter(page, request, "paws-haven-kl");
    const [milo, putih] = ["milo-vaccines", "putih-food"].map((id) => campaigns.find((campaign) => campaign.id === id)!);
    expect(putih.raised).toBe(0);
    const { start: fill, end: track } = ends(await barOf(page, locale, milo));
    const bar = await barOf(page, locale, putih);
    // Each pixel, also at the round ends: it is not the fill, and it does not look like the fill.
    for (const colour of each(bar.rows.flat())) {
      expect(contrastRatio(colour, fill), `${colour} and the fill ${fill} of Milo`).toBeGreaterThanOrEqual(minimumRatio.ui);
    }
    expect(ends(bar)).toEqual({ start: track, end: track });
    expectWidth(bar, 0, colours[theme]);
    expectInside(bar, colours[theme]);
    if (locale === "en") await proof(page, `k2-${width}`, page.locator("#map .map-entry").filter({ hasText: putih.name.en }));
  });
}
