import { expect } from "@playwright/test";

import { openMember } from "../../b148t/controls";
import { test } from "../../b148t/db/fixture";
import { writeAbout, writeCard } from "../../b148t/member";
import { expectJob } from "../../b148t/stub";
import { cases, directions, personName } from "../../b148t/texts";
import { expectPage } from "../../b148t/visitor";
import { pictures } from "../../b75t/proof";
import { expectJudged, expectSources } from "../requests";
import { atEachWidth } from "../widths";

// B-202 criterion 2: the about reply is in the source language, and the card reply is a mix. "k2": the model
// confirms them, and the rules refuse them. "k2-unlisted": the meaning check refuses them.
const kinds = { k2: cases.b202tListed, "k2-unlisted": cases.b202tUnlisted };
for (const [source, other] of directions) {
  test.describe(source, () => {
    test.use({ source });
    for (const [kind, { about, card }] of Object.entries(kinds))
      test(`${kind} ${source}: the ${other} page shows the original texts and the note`, async ({ page, shelter, visitor }) => {
        const person = { name: personName[source], ...card[source] };
        await openMember(page, source, shelter);
        await writeAbout(page, source, about[source].about);
        await writeCard(page, source, person);
        for (const parts of [about[source], card[source]]) await expectJob(shelter, parts, "succeeded", "rejected");
        expectSources([about[source], card[source]]);
        expectJudged(kind === "k2" ? [] : [card.bad[other]]);

        await visitor.goto(`/${other}/shelter/${shelter}`);
        await atEachWidth(visitor, async () => {
          await expectPage(visitor, shelter, about[source].about, [person], { kind: "original", source, page: other });
          for (const wrong of [about.bad[other].about, card.bad[other].text])
            await expect(visitor.getByRole("main")).not.toContainText(wrong);
        });
        await pictures(visitor, other === "ms" ? kind : `${kind}-en`);
      });
  });
}
