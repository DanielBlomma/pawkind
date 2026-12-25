import { pictures } from "../../b75t/proof";
import { expectNoAxeIssue } from "../axe";
import { openMember } from "../controls";
import { goodTexts, openTranslated, writeGood } from "../good";
import { changeCardText, writeAbout } from "../member";
import { expectFields } from "../spell";
import { cases, directions } from "../texts";
import { expectAbout, expectCard, expectPage } from "../visitor";
import { test } from "./fixture";

// B-148 criterion 5: axe on the page with translations, on the page with originals, and in the edit mode.
for (const [source, other] of directions) {
  test.describe(source, () => {
    test.use({ source });
    test(`k5 /${other}: no critical or serious axe issue in each theme, with the notes and in edit mode`, async ({ page, shelter, visitor }) => {
      test.setTimeout(400_000);
      const good = goodTexts(source, other);
      const written = goodTexts(source, source).cards.map((one) => ({ ...one, lang: source }));
      await writeGood(page, shelter, source);
      await openTranslated(visitor, shelter, source, other);
      const translated = { kind: "translated", source, page: other } as const;
      await expectNoAxeIssue(visitor, () => expectPage(visitor, shelter, good.about, good.cards, translated));
      if (other === "en") await pictures(visitor, "k5");

      const about = cases.fail.about[source].about;
      written[0].text = cases.fail.card[source].text;
      await writeAbout(page, source, about);
      await changeCardText(page, source, written[0].text);
      const original = { kind: "original", source, page: other } as const;
      await expectNoAxeIssue(visitor, async () => {
        await expectAbout(visitor, shelter, about, original);
        await expectCard(visitor, shelter, written[0], original);
      });

      await openMember(page, other, shelter);
      await expectNoAxeIssue(page, () => expectFields(page, other, { about, lang: source }, written));
    });
  });
}
