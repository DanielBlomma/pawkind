import { expect } from "@playwright/test";

import { openMember } from "../controls";
import { writeAbout, writeCard } from "../member";
import { expectJob } from "../stub";
import { cases, directions, personName } from "../texts";
import { expectAbout, expectCard } from "../visitor";
import { test } from "./fixture";

// B-148: the text of the card has the name of the person, and the model translates that name (Hope to Harapan, Bunga to
// Flower). The check refuses the reply. The about text of the same page keeps its own good translation.
for (const [source, other] of directions) {
  test.describe(source, () => {
    test.use({ source });
    test(`k2 ${source} name: a translated name in the text is refused, and the about text is translated`, async ({ page, shelter, visitor }) => {
      const about = cases.good.about;
      const card = cases.name.card;
      const person = { name: personName[source], ...card[source] };
      await openMember(page, source, shelter);
      await writeAbout(page, source, about[source].about);
      await writeCard(page, source, person);
      await expectJob(shelter, about[source], "succeeded", null);
      await expectJob(shelter, card[source], "succeeded", "rejected");

      await visitor.goto(`/${other}/shelter/${shelter}`);
      await expectAbout(visitor, shelter, about[other].about, { kind: "translated", source, page: other });
      await expectCard(visitor, shelter, person, { kind: "original", source, page: other });
      await expect(visitor.getByRole("main")).not.toContainText(source === "en" ? "Harapan" : "Flower");
    });
  });
}
