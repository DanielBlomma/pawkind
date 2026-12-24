import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { approvedShelter, saveInApi } from "../b22/steps";
import { sourceGroups } from "./proofRows";
import { savedFacts } from "./sourceLang";

/** A new approved shelter saves a draft on the saved page, then opens the saved draft on the other page. */
export async function openSaved(page: Page, saved: Loc, other: Loc, facts = savedFacts[saved]) {
  await approvedShelter(page, saved);
  const id = await saveInApi(page, saved, facts);
  await page.goto(`/${other}/shelters/drafts/${id}?dashboard=own`);
  await expect(page.getByRole("main").getByLabel(texts[other].DraftEditor.parts.title)).toBeEnabled();
  return page.evaluate(sourceGroups);
}

/** The proof picture of the full page in .orkestern/bevis/ (the motor reads it; git does not keep it). */
export const shot = (page: Page, name: string) =>
  page.screenshot({ path: new URL(`../../../../.orkestern/bevis/${name}.png`, import.meta.url).pathname, fullPage: true });
