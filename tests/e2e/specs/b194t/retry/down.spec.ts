import { expect } from "@playwright/test";

import { locales, texts } from "../../b19/login";
import { test } from "../../b194/member";
import { downPort } from "../../b20t/down";
import { sql } from "../../b28/db";
import { startGate } from "../../donate/b21t/gate";
import { pay } from "../pay";
import { openReview } from "../review";
import { main } from "../steps";

test.skip(!downPort, "Only for the API down run (down.config.ts).");

/** The ids of all donations of the campaign. */
const donations = (slug: string) =>
  sql("SELECT CAST(d.id AS text) FROM donation_simulations d JOIN campaigns c ON c.id = d.campaign_id WHERE c.slug = :slug", { slug }).flat();

// B-194: the API stops on the review of a member campaign. Each language has a campaign of its own with no donation.
for (const locale of locales) {
  test(`/${locale}: a push with the API down gives an error, and the next push gives one donation`, async ({ page, member }) => {
    const { id, animal } = locale === "ms" ? member.translated : member.campaign;
    const t = texts[locale].Donate;
    let gate = await startGate();
    try {
      await openReview(page, locale, id, animal.name);
      expect(donations(id)).toEqual([]);
      await gate.stop();
      await main(page).getByRole("button", { name: t.paid }).click();
      await expect(main(page).getByRole("alert")).toContainText(t.apiUnavailable);
      expect(donations(id)).toEqual([]);
      gate = await startGate();
      const reference = await pay(page, locale, id);
      expect(donations(id)).toEqual([reference]);
    } finally {
      await gate.stop().catch(() => {});
    }
  });
}
