import { expect, type Page } from "@playwright/test";

import { photo } from "../../b12t";
import { fillFacts } from "../../b12t-flow";
import { texts } from "../../b19/login";
import { sendButton } from "../../b22/send";
import { editorId } from "../../b22t/editor";
import type { Facts } from "../expected";

/** The facts that the ms shelter types (fillFacts), with a care need in Bahasa Melayu. */
export const luna: Facts = { name: "Luna", en: "a cat", ms: "kucing", care: "Pembedahan mata untuk Luna", target: "RM 1,500" };

/** On the own dashboard in ms: New campaign, the facts with the ms care need, and Continue. Gives the id. file: another photo. */
export async function newDraft(page: Page, file?: Awaited<ReturnType<typeof photo>>) {
  const t = texts.ms.NewCampaign;
  const main = page.getByRole("main");
  await page.goto("/ms/shelters");
  await main.getByRole("link", { name: t.title }).click();
  await main.getByLabel(t.photoLabel).setInputFiles(file ?? (await photo(page)));
  await expect(main.getByRole("img", { name: t.photoPreview })).toBeVisible();
  await main.getByRole("button", { name: t.continue }).click();
  await fillFacts(page, "ms");
  await main.getByLabel(t.careNeedLabel).fill(luna.care);
  await main.getByRole("button", { name: t.continue }).click();
  return editorId(page, "ms");
}

/** In the editor of the draft: "Send to the moderator" (B-66). The campaign is in review. */
export async function toReview(page: Page) {
  await (await sendButton(page, "ms")).click();
  await expect(page).toHaveURL("/ms/shelters");
}
