import { expect } from "@playwright/test";

import { locales } from "../b12t";
import { panelOf } from "../b180/suggestions";
import { shots, writeShots } from "../b144t/shots";
import { test } from "../consoleErrors";
import { lunaFacts, openDemo } from "./draft";
import { retype } from "./words";

const dog = { ...lunaFacts, species: "dog", age: "", animalName: "Bobby {age}" };
/** Each fixed text with the facts of the shelter and nothing more. */
const cases = {
  "the age": [lunaFacts, { en: ["Meet Luna, a cat. Age: 3 years.", "Luna is a cat. Age: 3 years."], ms: ["Kenali Luna, seekor kucing. Umur: 3 years.", "Luna ialah seekor kucing. Umur: 3 years."] }],
  "no age, and a name with braces": [dog, { en: ["Meet Bobby {age}, a dog.", "Bobby {age} is a dog."], ms: ["Kenali Bobby {age}, seekor anjing.", "Bobby {age} ialah seekor anjing."] }],
} as const;

for (const locale of locales) {
  for (const [name, [facts, group]] of Object.entries(cases)) {
    test(`${locale}: K4 the suggestions have only the facts of the shelter: ${name}`, async ({ page }) => {
      const { field } = await openDemo(page, locale, facts);
      const { texts, panel } = panelOf(page, locale);
      await retype(field("story"), "Penang, 7 kg, RM 900.");
      await expect(texts).toHaveText([...group[locale]]);
      await expect(panel).not.toContainText(/Penang|7|900/);
      const pictures = await shots({ page }, panel);
      if (name === "the age") writeShots(locale === "en" ? "k4" : "k4-ms", pictures);
    });
  }
}
