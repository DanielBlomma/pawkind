import { expect } from "@playwright/test";

import { seed } from "../b75map/map";
import { expectWidth } from "../b190t/bar";
import type { Drawn } from "../b190t/picture";
import { views } from "../b190t/shelter";
import { test } from "../consoleErrors";
import { proof } from "../proofSteps";
import { expectAround } from "./around";
import { barOf, openDiscover, selectShelter } from "./card";
import { colours } from "./colours";
import { expectContrast } from "./ends";

const theme = "high-contrast";
// Paws Haven KL is the last shelter, so the picture shows its card.
const shelters = [...seed.map(({ id }) => id).filter((id) => id !== "paws-haven-kl"), "paws-haven-kl"];

// B-200 criterion 1: in high contrast, the fill has 3:1 or more to the track, and the width of the API amounts.
for (const { locale, width } of views) {
  test(`k1 /${locale} at ${width}: each bar of each shelter has a clear fill with the width of the percent`, async ({ page, request }) => {
    await openDiscover(page, { locale, width, theme });
    const bars: { id: string; ratio: number; bar: Drawn }[] = [];
    for (const id of shelters) {
      for (const campaign of await selectShelter(page, request, id)) {
        bars.push({ id: campaign.id, ratio: campaign.raised / campaign.target, bar: await barOf(page, locale, campaign) });
      }
    }
    const partly = bars.filter(({ ratio }) => ratio > 0 && ratio < 1);
    expect(partly.map(({ id }) => id)).toEqual(expect.arrayContaining(["milo-vaccines", "max-sterilisation"]));
    for (const { id, bar } of partly) expectContrast(bar, id);
    for (const { ratio, bar } of bars) {
      expectWidth(bar, ratio, colours[theme]);
      expectAround(bar, colours[theme]);
    }
    if (locale === "en") await proof(page, `k1-${width}`, page.locator("#map .map-card"));
  });
}
