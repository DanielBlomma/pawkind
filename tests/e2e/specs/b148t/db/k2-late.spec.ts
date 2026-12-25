import { openMember } from "../controls";
import { goodTexts, openTranslated, writeGood } from "../good";
import { changeCardText, writeAbout } from "../member";
import { expectJob, release } from "../stub";
import { cases, directions } from "../texts";
import { expectAbout, expectCard } from "../visitor";
import { test } from "./fixture";

// B-148: a new save after a good translation. While the model works, and after it fails, the visitor reads the new
// original and never the old translation.
for (const [source, other] of directions) {
  test.describe(source, () => {
    test.use({ source });
    test(`k2 ${source} late: a changed text never shows the old translation`, async ({ page, shelter, visitor }) => {
      test.setTimeout(120_000);
      const { about, card } = cases.late;
      const [{ name }] = goodTexts(source, source).cards;
      await writeGood(page, shelter, source);
      await openTranslated(visitor, shelter, source, other);

      await openMember(page, source, shelter);
      await writeAbout(page, source, about[source].about);
      await changeCardText(page, source, card[source].text);
      const seesOriginal = async (state: string, error: string | null) => {
        for (const parts of [about[source], card[source]]) await expectJob(shelter, parts, state, error);
        await visitor.reload();
        const seen = { kind: "original", source, page: other } as const;
        await expectAbout(visitor, shelter, about[source].about, seen);
        await expectCard(visitor, shelter, { name, ...card[source] }, seen);
      };
      await seesOriginal("running", null);
      release();
      await seesOriginal("succeeded", "failed");
    });
  });
}
