import { expect } from "@playwright/test";

import { shot } from "../../b139t/shots";
import { expectSeen } from "../../b158t/seen";
import { locales } from "../../b19/login";
import { apiCampaigns } from "../../b31t/data";
import { section } from "../../b31t/page";
import { deleteTestDonations } from "../../donate/db";
import { test } from "../member";
import { fullCard, openSponsors, recommendedCard, typeOfHelp } from "../page";

const demo = { rescue: "lucky-rescue", sterilisation: "oyen-sterilisation" };

// The donations of other specs can fill the target of a demo campaign, and the sponsor page then hides it.
test.beforeEach(() => deleteTestDonations());

// B-209 criterion 3: old behavior, so this test also passes on the code before B-209.
for (const locale of locales) {
  test(`/${locale}/sponsors: a demo campaign and a translated campaign have no lang`, async ({ page, request, campaigns }) => {
    const list = await apiCampaigns(request);
    await openSponsors(page, locale);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    for (const { id, cause, text } of [campaigns.enTranslated, campaigns.msTranslated]) {
      const demoId = demo[cause as keyof typeof demo];
      await typeOfHelp(page, locale).selectOption(cause);
      const { name } = list.find((each) => each.id === demoId)!;
      expect(name.en).not.toBe(name.ms);
      for (const [slug, title] of [[demoId, name[locale]], [id, text[locale].name]]) {
        for (const card of [fullCard(page, slug), recommendedCard(page, locale, title)]) {
          await expect(card).toHaveCount(1);
          await expectSeen(card.getByText(title, { exact: true }).first());
          await expect(card.locator("[lang]")).toHaveCount(0);
          expect(await card.evaluate((element) => element.closest("[lang]")?.tagName)).toBe("HTML");
        }
      }
      await expectSeen(fullCard(page, id).getByText(text[locale].purpose, { exact: true }));
      const parts = [section(page, locale), page.locator("fieldset").filter({ has: fullCard(page, id) })];
      await shot(page, locale === "ms" && cause === "rescue" ? "k3" : `k3-${locale}-${cause}`, ...parts);
    }
  });
}
