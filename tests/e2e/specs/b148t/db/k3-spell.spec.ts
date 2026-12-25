import { pictures } from "../../b75t/proof";
import { openMember } from "../controls";
import { goodTexts, openTranslated, writeGood } from "../good";
import { writeAbout, writeCard } from "../member";
import { expectFields } from "../spell";
import { cases, directions } from "../texts";
import { test } from "./fixture";

// B-148 criterion 3: a member edits the page. The spell check has the language of each text, also on the page in the
// other language, where the fields show the original and not the translation.
for (const [source, other] of directions) {
  test.describe(source, () => {
    test.use({ source });
    test(`k3 ${source}: the edit fields have the spell check in the language of the text`, async ({ page, shelter, visitor }) => {
      test.setTimeout(90_000);
      const { about, cards } = goodTexts(source, source);
      const written = cards.map((card) => ({ ...card, lang: source }));
      await writeGood(page, shelter, source);
      await expectFields(page, source, { about, lang: source }, written);
      await openTranslated(visitor, shelter, source, other);

      await openMember(page, other, shelter);
      await expectFields(page, other, { about, lang: source }, written);
      if (other === "ms") await pictures(page, "k3");

      // On this page, a new card is in the page language. A changed text keeps its language. The same after a reload.
      const added = { name: "Mei Tan", ...cases.fail.card[other] };
      const changed = { about: cases.fail.about[source].about, lang: source };
      await writeCard(page, other, added);
      await writeAbout(page, other, changed.about);
      const all = [...written, { ...added, lang: other }];
      await expectFields(page, other, changed, all);
      await openMember(page, other, shelter);
      await expectFields(page, other, changed, all);
    });
  });
}
