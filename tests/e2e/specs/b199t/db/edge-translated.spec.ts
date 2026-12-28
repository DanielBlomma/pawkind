import { openMember } from "../../b148t/controls";
import { test } from "../../b148t/db/fixture";
import { writeAbout } from "../../b148t/member";
import { expectJob } from "../../b148t/stub";
import { cases, directions } from "../../b148t/texts";
import { expectAbout } from "../../b148t/visitor";

// B-199 edge cases: a word with hyphens and also a conjunction between words ("separate"), and a dash with spaces
// before that conjunction ("dash"). "oneSide": hyphens in en, and separate words with a conjunction in ms. The visitor reads the translation.
const { separate, dash, oneSide } = cases.b199t;
for (const [source, other] of directions) {
  test.describe(source, () => {
    test.use({ source });
    for (const [kind, text] of Object.entries({ separate, dash, oneSide }))
      test(`edge ${source} ${kind}: the ${other} page shows the translation`, async ({ page, shelter, visitor }) => {
        await openMember(page, source, shelter);
        await writeAbout(page, source, text[source].about);
        await expectJob(shelter, text[source], "succeeded", null);
        await visitor.goto(`/${other}/shelter/${shelter}`);
        await expectAbout(visitor, shelter, text[other].about, { kind: "translated", source, page: other });
      });
  });
}
