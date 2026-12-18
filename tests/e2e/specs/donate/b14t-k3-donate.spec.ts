import { expect } from "@playwright/test";

import { progressText } from "../campaignText";
import { test } from "../consoleErrors";
import { locales, publish, toPreview } from "../b14t";
import { donate, raisedTexts } from "../b14t-k3-sum";

/** The raised amount at the start of a progress text, for example 120 in "RM 120 raised of RM 500 (24%)". */
const raisedIn = (progress: string) => Number(/^RM\s?([\d,.]+)/.exec(progress)![1].replaceAll(",", ""));

// B-14 K3 with decision #2469: each simulated donation adds to the public raised amount. An update does not
// change it, and the dashboard keeps its fixed list.
for (const locale of locales) {
  test(`${locale}: donations of RM 20 and RM 10,000 add RM 10,020, and a published update adds nothing`, async ({ page }) => {
    const before = await raisedTexts(page, locale);
    expect(before.discover).toBe(before.progress);
    await donate(page, locale, "20");
    await donate(page, locale, "10000");
    await toPreview(page, locale, "An update");
    await publish(page, locale);
    const after = await raisedTexts(page, locale);
    const expected = progressText(locale, raisedIn(before.progress) + 10_020, 500);
    expect(after).toEqual({ ...before, money: after.money, progress: expected, discover: expected });
    expect(after.money).not.toBe(before.money);
  });
}
