import { expect } from "@playwright/test";

import { test } from "../../b156/db/member";
import { reviewOf } from "../../b156/review";
import { approvedShelter } from "../../b22/steps";
import { pictures } from "../../b22t/picture";
import { withDonations } from "../../b190t/donations";
import { discoverCard } from "../../b66/public";
import { approveItem, itemPictures } from "../../b66t/queue";
import { scriptPdf } from "../files";
import { donorPage, donorSees } from "../labels";
import { draftWith, sendDraft } from "../send";

/** B-156 criterion 4: the shelter adds the file, the moderator approves without a look at it, and the donor sees the label. */
for (const locale of ["en", "ms"] as const) {
  test(`${locale}: a campaign with a file shows Verified need on Discover and on its page in en and ms`, async ({ page, browser, shelter }) => {
    test.setTimeout(90_000);
    await approvedShelter(page, locale, shelter);
    const title = `Kiki label ${Date.now()}`;
    const id = await draftWith(page, locale, scriptPdf());
    await sendDraft(page, locale, id, title);
    const queue = await reviewOf(browser, locale, title, shelter.moderator);
    await approveItem(queue.item, locale);

    const { donor, errors } = await donorPage(browser);
    for (const shown of ["ms", "en"] as const) await donorSees(donor, shown, id, ["verifiedNeed", "new"], ["verifiedNeed", "new"]);
    if (locale === "en") {
      await pictures(donor, "k4");
      await itemPictures(await discoverCard(donor, "en", id), "k4-discover");
    }
    // Exactly 80 % of RM 1,500: the card has at most two labels, in the sequence of #2732.
    await withDonations({ [id]: 1200 }, async () => {
      for (const shown of ["en", "ms"] as const) {
        await donorSees(donor, shown, id, ["almostThere", "verifiedNeed"], ["almostThere", "verifiedNeed", "new"]);
      }
    });
    expect([...errors(), ...queue.errors()]).toEqual([]);
  });
}
