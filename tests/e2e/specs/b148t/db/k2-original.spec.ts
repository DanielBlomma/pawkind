import { pictures } from "../../b75t/proof";
import { openMember } from "../controls";
import { writeAbout, writeCard } from "../member";
import { expectJob } from "../stub";
import { cases, directions, personName } from "../texts";
import { expectPage } from "../visitor";
import { test } from "./fixture";

// B-148 criteria 2 and 4: the model fails, the reply has a new place (the rule check refuses it), or the reply has a
// new meaning (the rule check accepts it, and the meaning check refuses it). The visitor reads only the original.
const errors = { fail: "failed", fact: "rejected", meaning: "rejected" } as const;
const kinds = ["fail", "fact", "meaning"] as const;
for (const [source, other] of directions) {
  test.describe(source, () => {
    test.use({ source });
    for (const kind of kinds) {
      test(`k2 ${source} ${kind}: the ${other} page shows the original with its lang and the note`, async ({ page, shelter, visitor }) => {
        test.setTimeout(90_000);
        const { about, card } = cases[kind];
        const person = { name: personName[source], ...card[source] };
        await openMember(page, source, shelter);
        await writeAbout(page, source, about[source].about);
        await writeCard(page, source, person);
        for (const parts of [about[source], card[source]]) await expectJob(shelter, parts, "succeeded", errors[kind]);

        await visitor.goto(`/${other}/shelter/${shelter}`);
        await expectPage(visitor, shelter, about[source].about, [person], { kind: "original", source, page: other });
        if (kind === "fact" && other === "en") await pictures(visitor, "k2");
        await visitor.goto(`/${source}/shelter/${shelter}`);
        await expectPage(visitor, shelter, about[source].about, [person], { kind: "own", source, page: source });
      });
    }
  });
}
