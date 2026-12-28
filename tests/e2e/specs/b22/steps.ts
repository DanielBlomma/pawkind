import { expect, type Page } from "@playwright/test";

import { photo } from "../b12t";
import { fillFacts, luna } from "../b12t-flow";
import { expectPhotoSaved } from "../b180/saved";
import type { Account } from "../b19/accounts";
import { texts, type Loc } from "../b19/login";
import { approve, waitingIdOf } from "../b62t/review";
import { newShelter, signUpWith, type NewShelter } from "../b62/signup";

type Approved = NewShelter & { moderator?: Account };

/** A new shelter that signs up in the page, then the moderator approves it (B-26). Its own dashboard is open. */
export async function approvedShelter(page: Page, locale: Loc = "en", shelter: Approved = newShelter()) {
  await signUpWith(page, shelter, locale);
  await expect(page).toHaveURL(`/${locale}/shelters`);
  approve(waitingIdOf(shelter.email), shelter.moderator);
  await page.reload();
  return shelter;
}

/** From the own dashboard: New campaign, the photo and the facts. Continue makes the draft (B-180), and the editor of the new draft opens (B-22). */
export async function saveInApi(page: Page, locale: Loc = "en", facts = luna) {
  const t = texts[locale].NewCampaign;
  const main = page.getByRole("main");
  await main.getByRole("link", { name: t.title }).click();
  await main.getByLabel(t.photoLabel).setInputFiles(await photo(page));
  await expect(main.getByRole("img", { name: t.photoPreview })).toBeVisible();
  await main.getByRole("button", { name: t.continue }).click();
  await fillFacts(page, locale, facts);
  await main.getByRole("button", { name: t.continue }).click();
  await expect(page).toHaveURL(new RegExp(`/${locale}/shelters/drafts/[^/?]+\\?dashboard=own$`));
  await expect(main.getByLabel(texts[locale].DraftEditor.parts.title)).toBeEnabled();
  await expectPhotoSaved(page);
  return new URL(page.url()).pathname.split("/").at(-1) as string;
}
