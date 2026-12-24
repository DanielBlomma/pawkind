import { expect } from "@playwright/test";

import { texts } from "../../b12t";
import { test } from "../../consoleErrors";
import { editorId } from "../../b22t/editor";
import { loggedInMember, makeCampaign } from "../../b22t/flow";
import { expectNoAxeIssue } from "../axe";
import { before, expectFields } from "../fields";
import { typeOver } from "../limits";
import { expectSpell } from "../spell";

const kiki = { name: "Kiki", age: "2 tahun", care: "Pembedahan kaki", target: "1,200" };

/**
 * B-124 criterion 3: the editor of an API draft keeps its fields and limit, and axe finds no issue, also for an ms
 * draft on the en page. A story at 1,000 characters is saved by Preview and comes back exactly after a new load.
 */
test("an ms API draft on the en page saves a story at the maximum length", async ({ page }) => {
  const t = texts.en.DraftEditor;
  const main = page.getByRole("main");
  const story = main.getByLabel(t.parts.story, { exact: true });
  await loggedInMember(page, "ms");
  await makeCampaign(page, "ms", kiki);
  const id = await editorId(page, "ms");
  await expectFields(page, before.draft);
  await expectNoAxeIssue(page, "ms draft on the ms page");
  const url = `/en/shelters/drafts/${id}?dashboard=own`;
  await page.goto(url);
  await expect(story).toHaveValue(`Kiki ialah seekor kucing. Umur: ${kiki.age}.`);
  await expectFields(page, before.draft);
  await expectNoAxeIssue(page, "ms draft on the en page");
  const text = await typeOver(story, 1000, "Kucing");
  await main.getByRole("button", { name: t.preview }).click();
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.previewTitle);
  await expect(main.getByRole("article")).toContainText(text);
  await page.goto(url);
  await expect(story).toHaveValue(text);
  await expectSpell(story, "ms");
});
