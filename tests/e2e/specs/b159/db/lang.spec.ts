import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { approvedShelter, saveInApi } from "../../b22/steps";
import { test } from "../../consoleErrors";
import { sourceRows } from "../sourceItems";
import { expectedRows, savedFacts, sortRows } from "../sourceLang";

// plan-b159: the saved age and care need keep the language of the saved draft on the page in the other language
// (#3389). The labels and the other values use the page language. A db spec, because it adds an approved shelter.
for (const [saved, other] of [["ms", "en"], ["en", "ms"]] as const) {
  test(`a draft saved in ${saved} shows its age and care need with lang=${saved} on the ${other} page`, async ({ page }) => {
    test.setTimeout(90_000);
    await approvedShelter(page, saved);
    const id = await saveInApi(page, saved, savedFacts[saved]);
    await page.goto(`/${other}/shelters/drafts/${id}?dashboard=own`);
    await expect(page.getByRole("main").getByLabel(texts[other].DraftEditor.parts.title)).toBeEnabled();
    expect(sortRows(await page.evaluate(sourceRows))).toEqual(expectedRows(saved, other));
  });
}
