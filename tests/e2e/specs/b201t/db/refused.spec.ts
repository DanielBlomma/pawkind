import { expect } from "@playwright/test";

import { setWidth, widths } from "../../axeStates/scan";
import { openMember } from "../../b148t/controls";
import { test } from "../../b148t/db/fixture";
import { writeAbout, writeCard } from "../../b148t/member";
import { expectJob, modelRequests } from "../../b148t/stub";
import { cases, directions, personName } from "../../b148t/texts";
import { expectPage } from "../../b148t/visitor";
import { pictures } from "../../b75t/proof";

// B-201 criteria 2 and 3. k2: another first day (about) and one of two days changed (card). The model confirms them, so
// the rules refuse them with one request each. k3: a new name after the correct day (about, one request), and the
// person Mei becomes May (card): the model says that it is a name (two requests; before B-201,
// the rules refused it with one).
const kinds = { k2: { ...cases.b201tDate, requests: [2] }, k3: { ...cases.b201tName, requests: [2, 3] } };
for (const [source, other] of directions) {
  test.describe(source, () => {
    test.use({ source });
    for (const [kind, { about, card, requests }] of Object.entries(kinds))
      test(`${kind} ${source}: the ${other} page shows the original texts and the note`, async ({ page, shelter, visitor }) => {
        const person = { name: personName[source], ...card[source] };
        await openMember(page, source, shelter);
        await writeAbout(page, source, about[source].about);
        await writeCard(page, source, person);
        for (const parts of [about[source], card[source]]) await expectJob(shelter, parts, "succeeded", "rejected");
        expect(requests).toContain(modelRequests().length);

        await visitor.goto(`/${other}/shelter/${shelter}`);
        for (const width of widths) {
          await setWidth(visitor, width);
          await expectPage(visitor, shelter, about[source].about, [person], { kind: "original", source, page: other });
        }
        await pictures(visitor, other === "ms" ? kind : `${kind}-en`);
      });
  });
}
