import { expect } from "@playwright/test";

import { goodTexts, openTranslated, writeGood } from "../good";
import { removeCard, writeAbout } from "../member";
import { directions } from "../texts";
import { texts } from "../../b75/shelter";
import { test } from "./fixture";

// B-148 edge cases: an empty about text and a team with no cards show no old translation and no note.
for (const [source, other] of directions) {
  test.describe(source, () => {
    test.use({ source });
    test(`edge ${source}: an empty about text and no cards show no translation and no note`, async ({ page, shelter, visitor }) => {
      test.setTimeout(90_000);
      await writeGood(page, shelter, source);
      await openTranslated(visitor, shelter, source, other);
      await expect(visitor.locator(".campaign-translation")).toHaveCount(3);

      await writeAbout(page, source, "");
      for (const { name } of goodTexts(source, source).cards) await removeCard(page, source, name);
      for (const locale of [other, source]) {
        await visitor.goto(`/${locale}/shelter/${shelter}`);
        await expect(visitor.locator("#team")).toContainText(texts[locale].ShelterPage.noTeam);
        await expect(visitor.locator(".shelter-about, .team-card, .campaign-translation")).toHaveCount(0);
      }
    });
  });
}
