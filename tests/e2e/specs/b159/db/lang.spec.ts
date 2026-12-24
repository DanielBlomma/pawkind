import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { approvedShelter } from "../../b22/steps";
import { test } from "../../consoleErrors";
import { sourceItems } from "../sourceItems";
import { saveDraftIn, savedFacts } from "../sourceLang";

// plan-b159: the saved age and care need keep the language of the saved draft on the page in the other language
// (#3389). The labels and the other values use the page language. A db spec, because it adds an approved shelter.
for (const [saved, other] of [["ms", "en"], ["en", "ms"]] as const) {
  test(`a draft saved in ${saved} shows its age and care need with lang=${saved} on the ${other} page`, async ({ page }) => {
    test.setTimeout(90_000);
    await approvedShelter(page, saved);
    const id = await saveDraftIn(page, saved);
    await page.goto(`/${other}/shelters/drafts/${id}?dashboard=own`);
    await expect(page.getByRole("main").getByLabel(texts[other].DraftEditor.parts.title)).toBeEnabled();
    const items = await page.evaluate(sourceItems);
    const { age, careNeed } = savedFacts[saved];
    const values = items.filter((item) => item.tag === "DD" && [age, careNeed].includes(item.text));
    expect(values.map((item) => item.text).sort()).toEqual([age, careNeed, careNeed].sort());
    expect(values.filter((item) => !item.seen || item.lang !== saved)).toEqual([]);
    const rest = items.filter((item) => !values.includes(item));
    expect(rest.filter((item) => item.tag === "DT").length).toBeGreaterThan(0);
    expect(rest.filter((item) => !item.seen || item.lang !== other)).toEqual([]);
  });
}
