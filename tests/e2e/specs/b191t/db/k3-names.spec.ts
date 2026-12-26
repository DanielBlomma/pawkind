import { expect } from "@playwright/test";

import { test } from "../../b148t/db/fixture";
import { openMember } from "../../b148t/controls";
import { writeAbout } from "../../b148t/member";
import { expectDone, expectJob } from "../../b148t/stub";
import { cases, directions } from "../../b148t/texts";
import { expectAbout } from "../../b148t/visitor";
import { pictures } from "../../b75t/proof";

// B-191 criterion 3: the reply of the model has a new name, a changed name or a wrong structure. The worker refuses it,
// and the page in the other language shows the original text with its lang and the note.
const texts = Object.entries(cases.b191tNames);
for (const [source, other] of directions) {
  test.describe(source, () => {
    test.use({ source });
    test(`k3 ${source}: the ${other} page shows the original text, and not the new name`, async ({ page, shelter, visitor }) => {
      test.setTimeout(120_000);
      await openMember(page, source, shelter);
      for (const [kind, text] of texts) {
        await test.step(kind, async () => {
          await writeAbout(page, source, text[source].about);
          await expectDone(shelter, text[source]);
          await visitor.goto(`/${other}/shelter/${shelter}`);
          await expectAbout(visitor, shelter, text[source].about, { kind: "original", source, page: other });
          await expect(visitor.getByRole("main")).not.toContainText(text.bad[other].about);
          await expectJob(shelter, text[source], "succeeded", "rejected");
          if (kind === "twoSentences" && source === "en") await pictures(visitor, "k3");
        });
      }
    });
  });
}
