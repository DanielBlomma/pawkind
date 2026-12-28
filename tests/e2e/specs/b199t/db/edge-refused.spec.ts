import { expect } from "@playwright/test";

import { openMember } from "../../b148t/controls";
import { test } from "../../b148t/db/fixture";
import { writeAbout } from "../../b148t/member";
import { expectJob, modelRequests } from "../../b148t/stub";
import { cases, directions } from "../../b148t/texts";
import { expectAbout } from "../../b148t/visitor";
import { pictures } from "../../b75t/proof";

// B-199 edge cases: the visitor reads the original text with the note. "refused": the meaning check does not confirm
// the translation (the second request). "added": the reply has a new claim after a conjunction, and the rules refuse it
// before the meaning check, which would confirm it (one request).
const { refused, added } = cases.b199t;
const kinds = { refused: { text: refused, requests: 2 }, added: { text: added, requests: 1 } };
for (const [source, other] of directions) {
  test.describe(source, () => {
    test.use({ source });
    for (const [kind, { text, requests }] of Object.entries(kinds))
      test(`edge ${source} ${kind}: the ${other} page shows the original text and the note`, async ({ page, shelter, visitor }) => {
        await openMember(page, source, shelter);
        await writeAbout(page, source, text[source].about);
        await expectJob(shelter, text[source], "succeeded", "rejected");
        expect(modelRequests()).toHaveLength(requests);

        await visitor.goto(`/${other}/shelter/${shelter}`);
        await expectAbout(visitor, shelter, text[source].about, { kind: "original", source, page: other });
        await expect(visitor.getByRole("main")).not.toContainText(text.bad[other].about);
        await pictures(visitor, `edge-${kind}-${other}`);
      });
  });
}
