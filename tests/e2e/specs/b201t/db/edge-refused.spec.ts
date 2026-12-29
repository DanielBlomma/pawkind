import { openMember } from "../../b148t/controls";
import { test } from "../../b148t/db/fixture";
import { writeAbout } from "../../b148t/member";
import { expectDone, expectJob } from "../../b148t/stub";
import { cases, directions } from "../../b148t/texts";
import { expectAbout } from "../../b148t/visitor";
import { pictures } from "../../b75t/proof";

// B-201 edge cases. "month": June becomes July. "meiLing": the person Mei Ling becomes May Ling, and the text also has
// the month May. "everyDay": the same, after "setiap hari". The visitor reads the original text with the note.
for (const [source, other] of directions) {
  test.describe(source, () => {
    test.use({ source });
    for (const [kind, text] of Object.entries(cases.b201tEdge))
      test(`edge ${source} ${kind}: the ${other} page shows the original text and the note`, async ({ page, shelter, visitor }) => {
        await openMember(page, source, shelter);
        await writeAbout(page, source, text[source].about);
        await expectDone(shelter, text[source]);
        await visitor.goto(`/${other}/shelter/${shelter}`);
        await pictures(visitor, `edge-${kind}-${other}`);
        await expectAbout(visitor, shelter, text[source].about, { kind: "original", source, page: other });
        await expectJob(shelter, text[source], "succeeded", "rejected");
      });
  });
}
