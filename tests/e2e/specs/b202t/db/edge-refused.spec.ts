import { expect } from "@playwright/test";

import { openMember } from "../../b148t/controls";
import { test } from "../../b148t/db/fixture";
import { writeAbout } from "../../b148t/member";
import { expectJob } from "../../b148t/stub";
import { cases, directions } from "../../b148t/texts";
import { expectAbout } from "../../b148t/visitor";
import { pictures } from "../../b75t/proof";
import { expectSources } from "../requests";

// B-202 edge cases with a short text. "newName": the reply starts with the new name Bella, and the model calls it a
// name. "notConfirmed": the model does not confirm a correct reply. The visitor reads the original text with the note.
const { newName, notConfirmed } = cases.b202tEdge;
const kinds = { newName: { text: newName, reply: newName.bad }, notConfirmed: { text: notConfirmed, reply: notConfirmed } };
for (const [source, other] of directions) {
  test.describe(source, () => {
    test.use({ source });
    for (const [kind, { text, reply }] of Object.entries(kinds))
      test(`edge ${source} ${kind}: the ${other} page shows the original text and the note`, async ({ page, shelter, visitor }) => {
        await openMember(page, source, shelter);
        await writeAbout(page, source, text[source].about);
        await expectJob(shelter, text[source], "succeeded", "rejected");
        expectSources([text[source]]);

        await visitor.goto(`/${other}/shelter/${shelter}`);
        await expectAbout(visitor, shelter, text[source].about, { kind: "original", source, page: other });
        await expect(visitor.getByRole("main")).not.toContainText(reply[other].about);
        await pictures(visitor, `edge-${kind}-${other}`);
      });
  });
}
