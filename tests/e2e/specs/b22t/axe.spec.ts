import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, texts } from "../b19/login";
import { axeInEachTheme } from "../b62/axe";
import { editorId, previewStory } from "./editor";
import { facts, loggedInMember, makeCampaign } from "./flow";
import { sendButton } from "../b22/send";

/** B-22 with #2126: the pages of an approved own shelter pass axe in each theme, in en and ms. */
for (const locale of locales) {
  test(`${locale}: step 2, the editor with its preview, the dashboard and In review pass axe`, async ({ page }) => {
    test.setTimeout(90_000);
    const t = texts[locale];
    const main = page.getByRole("main");
    await loggedInMember(page, locale);
    await makeCampaign(page, locale, facts, () => axeInEachTheme(page));
    const id = await editorId(page, locale);
    await axeInEachTheme(page);
    await previewStory(page, "Kiki needs help.", locale);
    await expect(main.getByRole("article")).toBeVisible();
    await sendButton(page, locale);
    await axeInEachTheme(page);
    await main.getByRole("button", { name: t.DraftEditor.send }).click();
    await expect(page).toHaveURL(`/${locale}/shelters`);
    await expect(main.getByText(t.Shelter.status.inReview)).toBeVisible();
    await axeInEachTheme(page);
    await page.goto(`/${locale}/shelters/drafts/${id}?dashboard=own`);
    await expect(main.getByRole("status").filter({ hasText: t.Shelter.status.inReview })).toBeVisible();
    await axeInEachTheme(page);
    await page.goto(`/${locale}/shelters/drafts/not-a-campaign?dashboard=own`);
    await expect(main.getByText(t.OwnCampaign.notFoundText)).toBeVisible();
    await axeInEachTheme(page);
  });
}
