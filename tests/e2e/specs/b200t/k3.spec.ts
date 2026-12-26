import { seed } from "../b75map/map";
import { expectWidth } from "../b190t/bar";
import { expectInside } from "../b190t/inside";
import { views } from "../b190t/shelter";
import { test } from "../consoleErrors";
import { proof } from "../proofSteps";
import { barOf, openDiscover, selectShelter } from "./card";
import { colours } from "./colours";

const shelters = [...seed.map(({ id }) => id).filter((id) => id !== "paws-haven-kl"), "paws-haven-kl"];

// B-200 criterion 3: the default theme keeps its colours. This test passes before and after the change.
for (const { locale, width } of views) {
  test(`k3 /${locale} at ${width}: each bar keeps the marigold fill on the green track`, async ({ page, request }) => {
    await openDiscover(page, { locale, width, theme: "default" });
    for (const id of shelters) {
      for (const campaign of await selectShelter(page, request, id)) {
        const bar = await barOf(page, locale, campaign);
        expectWidth(bar, campaign.raised / campaign.target, colours.default);
        expectInside(bar, colours.default);
      }
    }
    if (locale === "en") await proof(page, `k3-${width}`, page.locator("#map .map-card"));
  });
}
