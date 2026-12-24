import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b12t";
import { expectSpell } from "./spell";

/** money: the target as the template writes it (the web template has a no-break space, the API a space). */
export type CatFacts = { name: string; age: string; care: string; money: string };

/** The template draft of a cat, written out from the CampaignDraft texts of en.json and ms.json. */
export function template(text: Loc, f: CatFacts) {
  const { money } = f;
  if (text === "en") {
    const story = `${f.name} is a cat. Age: ${f.age}.`;
    return { title: `Help ${f.name}: ${f.care}`, story, need: `The funding target is ${money}. The money pays for: ${f.care}` };
  }
  const story = `${f.name} ialah seekor kucing. Umur: ${f.age}.`;
  return { title: `Bantu ${f.name}: ${f.care}`, story, need: `Sasaran dana ialah ${money}. Wang ini membayar untuk: ${f.care}` };
}

/** The three parts on a page in locale have this text, and the spell check in the language of the text. */
export async function expectParts(page: Page, locale: Loc, text: Loc, f: CatFacts) {
  const labels = texts[locale].DraftEditor.parts;
  const values = template(text, f);
  for (const part of ["title", "story", "need"] as const) {
    const field = page.getByRole("main").getByLabel(labels[part], { exact: true });
    await expect(field).toHaveValue(values[part]);
    await expectSpell(field, text);
  }
}
