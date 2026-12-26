import { expect } from "@playwright/test";

import { setWidth, widths } from "../../axeStates/scan";
import { test } from "../../b148t/db/fixture";
import { openMember } from "../../b148t/controls";
import { writeAbout } from "../../b148t/member";
import { expectJob } from "../../b148t/stub";
import { cases, directions } from "../../b148t/texts";
import { expectAbout } from "../../b148t/visitor";
import { pictures } from "../../b75t/proof";

// B-191 criterion 5: a text that starts with an ordinary word. The real worker saves the translation of the model stub,
// and the visitor reads it with the note "Translated automatically".
const text = cases.firstWord.about;
for (const [source, other] of directions) {
  test.describe(source, () => {
    test.use({ source });
    test(`k5 ${source}: the ${other} page shows the translation and the note`, async ({ page, shelter, visitor }) => {
      await openMember(page, source, shelter);
      await writeAbout(page, source, text[source].about);
      await expectJob(shelter, text[source], "succeeded", null);

      await visitor.goto(`/${other}/shelter/${shelter}`);
      for (const width of widths) {
        await setWidth(visitor, width);
        await expectAbout(visitor, shelter, text[other].about, { kind: "translated", source, page: other });
        const scroll = await visitor.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(scroll, `scroll to the side at ${width} px`).toBeLessThanOrEqual(0);
      }
      await pictures(visitor, other === "ms" ? "k5" : "k5-en");
      await visitor.goto(`/${source}/shelter/${shelter}`);
      await expectAbout(visitor, shelter, text[source].about, { kind: "own", source, page: source });
    });
  });
}
