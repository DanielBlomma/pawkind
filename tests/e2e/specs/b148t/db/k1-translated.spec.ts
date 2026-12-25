import { expect } from "@playwright/test";

import { pictures } from "../../b75t/proof";
import { goodTexts, openTranslated, writeGood } from "../good";
import { modelRequests } from "../stub";
import { directions } from "../texts";
import { cardOf, expectPage } from "../visitor";
import { test } from "./fixture";

// B-148 criteria 1 and 4: the member writes, the worker translates with the model stub, and the visitor reads.
for (const [source, other] of directions) {
  test.describe(source, () => {
    test.use({ source });
    test(`k1 ${source} to ${other}: a visitor reads the translation, and the links open the original`, async ({ page, shelter, visitor }) => {
      test.setTimeout(90_000);
      const [original, translated] = [goodTexts(source, source), goodTexts(source, other)];
      await writeGood(page, shelter, source);
      await openTranslated(visitor, shelter, source, other);
      await expectPage(visitor, shelter, translated.about, translated.cards, { kind: "translated", source, page: other });
      if (other === "en") await pictures(visitor, "k1");

      const card = cardOf(visitor, original.cards[0].name);
      for (const [place, hash] of [[visitor.locator(".shelter-hero"), ""], [card, "#team"]] as const) {
        await visitor.goto(`/${other}/shelter/${shelter}`);
        await place.locator(".campaign-translation a").click();
        await expect(visitor).toHaveURL(`/${source}/shelter/${shelter}${hash}`);
        await expectPage(visitor, shelter, original.about, original.cards, { kind: "own", source, page: source });
        await expect(hash ? visitor.locator("#team") : visitor.locator(".shelter-about")).toBeInViewport();
      }

      // The translation and the meaning check of three texts. No part of a complete request has a name.
      const requests = modelRequests();
      expect(requests).toHaveLength(6);
      expect(requests.join("\n")).not.toMatch(/Hope|Bunga|Harapan|Flower|Melur|Sofea|\bLim\b/i);
    });
  });
}
