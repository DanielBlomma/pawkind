import { expect } from "@playwright/test";

import { setWidth, widths } from "../../axeStates/scan";
import { openMember } from "../../b148t/controls";
import { test } from "../../b148t/db/fixture";
import { writeAbout, writeCard } from "../../b148t/member";
import { expectJob } from "../../b148t/stub";
import { cases, directions, personName } from "../../b148t/texts";
import { expectPage } from "../../b148t/visitor";
import { pictures } from "../../b75t/proof";

// B-199 criterion 2: the model translates a word with hyphens, and the meaning check confirms it. The real worker saves
// the translation, and the visitor reads it with the note "Translated automatically".
const { good, card } = cases.b199t;
for (const [source, other] of directions) {
  test.describe(source, () => {
    test.use({ source });
    const name = personName[source];
    const translated = { kind: "translated", source, page: other } as const;

    test(`k2 ${source}: the ${other} page shows the translation of black-and-white`, async ({ page, shelter, visitor }) => {
      await openMember(page, source, shelter);
      await writeAbout(page, source, good[source].about);
      await writeCard(page, source, { name, ...card[source] });
      for (const parts of [good[source], card[source]]) await expectJob(shelter, parts, "succeeded", null);

      await visitor.goto(`/${other}/shelter/${shelter}`);
      for (const width of widths) {
        await setWidth(visitor, width);
        await expectPage(visitor, shelter, good[other].about, [{ name, ...card[other] }], translated);
        const scroll = await visitor.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(scroll, `scroll to the side at ${width} px`).toBeLessThanOrEqual(0);
      }
      await pictures(visitor, other === "ms" ? "k2" : "k2-en");
      await visitor.goto(`/${source}/shelter/${shelter}`);
      const own = { kind: "own", source, page: source } as const;
      await expectPage(visitor, shelter, good[source].about, [{ name, ...card[source] }], own);
    });
  });
}
