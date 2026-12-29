import { setWidth, widths } from "../../axeStates/scan";
import { openMember } from "../../b148t/controls";
import { test } from "../../b148t/db/fixture";
import { writeAbout, writeCard } from "../../b148t/member";
import { expectJob } from "../../b148t/stub";
import { cases, directions, personName } from "../../b148t/texts";
import { expectPage } from "../../b148t/visitor";
import { pictures } from "../../b75t/proof";

// B-201 criterion 1: the about text has a month and the team card has a day, each inside a sentence. The visitor reads
// the translation with the note "Translated automatically".
const { about, card } = cases.b201tGood;
for (const [source, other] of directions) {
  test.describe(source, () => {
    test.use({ source });
    const name = personName[source];

    test(`k1 ${source}: the ${other} page shows the month and the day`, async ({ page, shelter, visitor }) => {
      await openMember(page, source, shelter);
      await writeAbout(page, source, about[source].about);
      await writeCard(page, source, { name, ...card[source] });
      for (const parts of [about[source], card[source]]) await expectJob(shelter, parts, "succeeded", null);

      await visitor.goto(`/${other}/shelter/${shelter}`);
      const translated = { kind: "translated", source, page: other } as const;
      for (const width of widths) {
        await setWidth(visitor, width);
        await expectPage(visitor, shelter, about[other].about, [{ name, ...card[other] }], translated);
      }
      await pictures(visitor, other === "ms" ? "k1" : "k1-en");
    });
  });
}
