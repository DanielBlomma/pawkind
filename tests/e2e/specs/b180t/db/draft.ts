import { expect, type Page } from "@playwright/test";

import type { Loc } from "../../b19/login";
import { stored } from "../../b22t/db";
import { editorId } from "../../b22t/editor";
import { expectPhotoSaved } from "../../b180/saved";
import { saveDraft } from "../../b28/steps";
import type { NewShelter } from "../../b62/signup";
import { editor } from "../../b180/editor";

type Member = { email: string; open: (locale: Loc) => Promise<unknown> };

/** A new API draft of the member. The template texts are in the fields, because the e2e worker has no model key. */
export async function openApi(page: Page, locale: Loc, member: Member) {
  const account = (await member.open(locale)) as NewShelter;
  await saveDraft(page, locale);
  const id = await editorId(page, locale);
  await expectPhotoSaved(page);
  return { ...editor(page, locale), id, account };
}

/** The stories of the revisions in the database, oldest first. */
export const storiesOf = (id: string) => stored(id).revisions.map(([, { parts }]) => parts.story);
export const lastParts = (id: string) => stored(id).revisions.at(-1)![1].parts;

/** The newest revision gets this story. */
export const expectStored = (id: string, story: string) => expect.poll(() => lastParts(id).story, { timeout: 15_000 }).toBe(story);
