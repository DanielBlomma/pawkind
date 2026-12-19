import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, texts } from "../b19/login";
import { stored } from "./db";
import { editorId } from "./editor";
import { facts, loggedInMember, makeCampaign } from "./flow";
import { pictures } from "./picture";

const drafts = {
  en: ["Help Kiki: Leg operation", "Kiki is a cat.", "The funding target is RM 1,200. The money pays for: Leg operation"],
  ms: ["Bantu Kiki: Leg operation", "Kiki ialah seekor kucing.", "Sasaran dana ialah RM 1,200. Wang ini membayar untuk: Leg operation"],
};
const source = { animal_name: "Kiki", species: "cat", age: "", care_need: "Leg operation", target: 1200 };

/** B-22 criterion 5: without the optional age, the draft has only the typed facts and the fixed template. */
for (const locale of locales) {
  test(`${locale}: the draft without the age has only the source facts`, async ({ page }) => {
    const t = texts[locale].DraftEditor;
    const main = page.getByRole("main");
    await loggedInMember(page, locale);
    await makeCampaign(page, locale, { ...facts, age: "" });
    const id = await editorId(page, locale);
    const [title, story, need] = drafts[locale];

    const [[number, revision]] = stored(id).revisions;
    expect(number).toBe(1);
    expect(revision.facts).toEqual({ ...source, evidence: { name: "vet.pdf", type: "application/pdf" } });
    expect(revision.parts).toEqual({ title, story, need });
    expect(JSON.stringify(revision.parts)).not.toMatch(/Age|Umur|2 years/);
    await expect(main.getByLabel(t.parts.title)).toHaveValue(title);
    await expect(main.getByLabel(t.parts.story)).toHaveValue(story);
    await expect(main.getByLabel(t.parts.need)).toHaveValue(need);
    if (locale === "en") await pictures(page, "k5");
  });
}
