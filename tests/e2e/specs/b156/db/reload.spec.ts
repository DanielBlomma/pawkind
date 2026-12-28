import { expect } from "@playwright/test";

import { seriousAxeTargets } from "../../axeSteps";
import { proof } from "../../b12t-proof";
import { approvedShelter } from "../../b22/steps";
import { apiFile, isUpload, pdf } from "../api";
import { evidenceOf, expectSaved, makeDraft, toStep2 } from "../steps";
import { test } from "./member";

/** B-156: a reload loses the file of the form. The draft stays, and its page shows what the API has. */
for (const reached of [false, true]) {
  test(`a reload during the upload ${reached ? "after" : "before"} the API has the file`, async ({ page, shelter }) => {
    await approvedShelter(page, "en", shelter);
    await toStep2(page, "en", pdf);
    // The answer never comes back to the page.
    await page.route("**/evidence", async (route) => {
      if (reached) await route.fetch();
      await new Promise(() => {});
    });
    const started = page.waitForRequest(isUpload);
    const id = await makeDraft(page, "en");
    const { main, field, words, t } = evidenceOf(page, "en");
    await started;
    await expect(main.getByText(words.saving)).toBeVisible();
    await expect(main.getByRole("button", { name: t.DraftEditor.send })).toBeDisabled();
    await expect.poll(async () => (await apiFile(page, id)).status).toBe(reached ? 200 : 404);
    // The reload stops the upload. Only then the route ends, else it lets the upload go to the API.
    await page.reload();
    await page.unroute("**/evidence");
    if (!reached) {
      await expect(field).toHaveAccessibleDescription(`${words.missing} ${t.NewCampaign.evidenceHintOwn}`);
      await expect(main.getByText(words.saved, { exact: true })).toHaveCount(0);
      await proof(page, "k1-missing");
      expect(await seriousAxeTargets(page)).toEqual([]);
      await field.setInputFiles(pdf);
    }
    await expectSaved(page, "en");
    expect((await apiFile(page, id)).bytes.equals(pdf.buffer)).toBe(true);
  });
}
