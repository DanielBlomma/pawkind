import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, texts } from "../b19/login";
import { auditEvents } from "../b22/db";
import { approvedShelter, saveInApi } from "../b22/steps";
import { cards } from "./steps";
import { sendButton } from "../b22/send";

/** B-123 K3: a double click on "Send to the moderator" sends the campaign to review once. */
for (const locale of locales) {
  test(`${locale}: a double click on Send to the moderator of an approved shelter gives one campaign`, async ({ page }) => {
    const t = texts[locale];
    const main = page.getByRole("main");
    await approvedShelter(page, locale);
    const id = await saveInApi(page, locale);
    await main.getByLabel(t.DraftEditor.parts.title).fill("Twice");
    await main.getByRole("button", { name: t.DraftEditor.preview }).click();
    await (await sendButton(page, locale)).dblclick();
    await expect(page).toHaveURL(`/${locale}/shelters`);
    await expect(cards(page, "Twice")).toHaveCount(1);
    await expect(cards(page, "Twice")).toContainText(t.Shelter.status.inReview);
    await expect(main.getByRole("listitem")).toHaveCount(1);
    expect(auditEvents(id).filter(([action]) => action === "campaign.publish")).toHaveLength(1);
  });
}
