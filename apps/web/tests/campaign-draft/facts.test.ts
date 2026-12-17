import { expect, test } from "vitest";

import type { Locale } from "../../i18n/routing";
import type { DraftFact } from "../../lib/campaignDraft";
import type { NewCampaign } from "../../lib/newCampaignStore";
import { cases, draftOf, milo, valueOf } from "./helpers";

const facts: DraftFact[] = ["animalName", "age", "careNeed", "target"];
const qa = { ...milo, animalName: "QaName", age: "QaAge", careNeed: "QaNeed", target: 2345.5 };
const zx = { ...milo, animalName: "ZxPet", age: "ZxOld", careNeed: "ZxCare", target: 77 };

const entered = (c: NewCampaign, locale: Locale) => facts.filter((f) => valueOf(c, f, locale) !== "");

/** The draft text with each entered fact replaced by its name. */
function skeleton(c: NewCampaign, locale: Locale) {
  return draftOf(c, locale).map(({ text }) =>
    entered(c, locale).reduce((rest, fact) => rest.replaceAll(valueOf(c, fact, locale), `<${fact}>`), text),
  );
}

test.each(cases)("each part has the facts of its sources and no other fact (%o)", ({ locale, species, age }) => {
  const c = { ...qa, species, age: age ? qa.age : "" };
  for (const part of draftOf(c, locale)) {
    for (const fact of entered(c, locale)) {
      const shown = part.text.includes(valueOf(c, fact, locale));
      expect(shown, `${part.part} ${fact}`).toBe(part.sources.includes(fact));
    }
  }
});

test.each(cases)("the template adds no animal fact and no number (%o)", ({ locale, species, age }) => {
  const one = skeleton({ ...qa, species, age: age ? qa.age : "" }, locale);
  expect(skeleton({ ...zx, species, age: age ? zx.age : "" }, locale)).toEqual(one);
  expect(one.join(" ")).not.toMatch(/\d/);
});
