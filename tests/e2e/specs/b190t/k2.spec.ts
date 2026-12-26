import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { proof } from "../proofSteps";
import { expectWidth } from "./bar";
import { expectInside } from "./inside";
import { ratioOf } from "./ratio";
import { barOf, cardOf, colours, openShelter, themedViews } from "./shelter";

/** The channels of a colour, for example "#0F3326" to [15, 51, 38]. */
const channels = (colour: string) => [...Buffer.from(colour.slice(1), "hex")];

// B-190 criterion 2: at 0 %, all pixels of the bar are the track, or the soft edge between the track and the card.
for (const { locale, width, theme } of themedViews) {
  test(`k2 /${locale} ${theme} at ${width}: a campaign with 0 % has an empty bar`, async ({ page, request }) => {
    await openShelter(page, { locale, width, theme });
    const ratio = await ratioOf(request, "putih-food");
    expect(ratio).toBe(0);
    const bar = await barOf(page, "putih-food", ratio);
    expectWidth(bar, ratio, colours[theme]);
    expectInside(bar, colours[theme]);
    const [card, track] = [channels(colours[theme].card), channels(colours[theme].track)];
    const between = (value: number, i: number) => value >= Math.min(card[i], track[i]) - 1 && value <= Math.max(card[i], track[i]) + 1;
    expect(bar.rows.flat().filter((pixel) => !pixel.every(between)), "the pixels with a part of the fill colour").toEqual([]);
    if (locale === "en" && theme === "default") await proof(page, `k2-${width}`, cardOf(page, "putih-food"));
  });
}
