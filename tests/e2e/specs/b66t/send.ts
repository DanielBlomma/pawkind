import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { sendButton } from "../b22/send";
import { translationJob } from "../b66/db";

/**
 * From the preview: the edit view had only the three parts of the shelter, the preview has no text field, and Send
 * opens the dashboard at once: no translation step. Then the end of the job, with the error code of the stub.
 */
export async function sendWithoutStep(page: Page, locale: Loc, id: string, error: string | null) {
  const main = page.getByRole("main");
  await expect(main.getByRole("textbox")).toHaveCount(0);
  await (await sendButton(page, locale)).click();
  await expect(page).toHaveURL(`/${locale}/shelters`);
  await expect.poll(() => translationJob(id), { timeout: 30_000 }).toEqual([["succeeded", error]]);
  await expect(main.getByText(texts[locale].DraftEditor.parts.story, { exact: true })).toHaveCount(0);
}
