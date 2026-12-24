import { expect } from "@playwright/test";

import { texts } from "../../b12t";
import { test } from "../../consoleErrors";
import { editorId } from "../../b22t/editor";
import { loggedInMember, makeCampaign } from "../../b22t/flow";
import { pictures } from "../../b22t/picture";
import { expectParts } from "../drafts";

const typed = {
  en: { name: "Kiki", age: "2 years", care: "Leg operation", target: "1,200" },
  ms: { name: "Kiki", age: "2 tahun", care: "Pembedahan kaki", target: "1,200" },
};

/**
 * B-124 criterion 1: an API draft keeps the language of its text. The shelter makes it on the page of one language and
 * opens it on the page of the other language: the parts keep the text and the lang of the text.
 */
for (const [text, other] of [["ms", "en"], ["en", "ms"]] as const) {
  test(`an API draft in ${text} has lang ${text} on the ${other} page`, async ({ page }) => {
    const facts = { ...typed[text], money: "RM 1,200" };
    await loggedInMember(page, text);
    await makeCampaign(page, text, typed[text]);
    const id = await editorId(page, text);
    await expectParts(page, text, text, facts);
    await page.goto(`/${other}/shelters/drafts/${id}?dashboard=own`);
    await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toHaveText(texts[other].DraftEditor.editTitle);
    await expectParts(page, other, text, facts);
    await page.reload();
    await expectParts(page, other, text, facts);
    if (text === "ms") await pictures(page, "k1");
  });
}
