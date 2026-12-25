import { randomUUID } from "node:crypto";

import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { texts } from "../b19/login";
import { saveText } from "../b22/editor";
import { sendButton } from "../b22/send";
import { stored } from "./db";
import { editorId, previewStory } from "./editor";
import { loggedInMember, makeCampaign } from "./flow";
import { dropTrigger, failInserts } from "./trigger";

const t = texts.en;

/** B-22: an API error (500) and an API that does not answer in 5 s: a clear error, the text stays, no revision. */
for (const wait of [0, 7]) {
  test(`an edit when the API ${wait ? "does not answer" : "gives an error"}: the text stays`, async ({ page }) => {
    test.setTimeout(60_000);
    const main = page.getByRole("main");
    await loggedInMember(page);
    await makeCampaign(page);
    const id = await editorId(page);
    const name = `b22t_${randomUUID().replaceAll("-", "")}`;
    const where = `NEW.campaign_id = (SELECT id FROM campaigns WHERE slug = '${id}')`;
    failInserts(name, "campaign_revisions", where, wait);
    try {
      await previewStory(page, "A story that I typed.");
      await (await sendButton(page)).click();
      await expect(main.getByText(t.OwnCampaign.unavailable)).toBeVisible({ timeout: 15_000 });
      await expect(main.getByLabel(t.DraftEditor.parts.story)).toHaveValue("A story that I typed.");
      await expect(main.getByRole("button", { name: t.DraftEditor.send })).toBeEnabled();
    } finally {
      dropTrigger(name, "campaign_revisions");
    }
    expect(stored(id).revisions.map(([number]) => number)).toEqual([1]);
    await previewStory(page, "A story that I typed again.");
    await saveText(page);
    expect(stored(id).revisions.at(-1)?.[1].parts.story).toBe("A story that I typed again.");
  });
}
