import { expect, type Page } from "@playwright/test";

import { expectSaved } from "../b180/saved";
import type { Loc } from "../b12t";
import { readDemo } from "../demoStore";
import { facts, typed } from "./words";

export const unsavedKey = "pawkind-demo-unsaved";

/** The id of the draft in the address of the page. */
export const addressId = (page: Page) => /\/shelters\/drafts\/([0-9a-f-]{36})$/.exec(page.url())?.[1];

/** The campaign data of the tab: each key of an unsaved campaign and of a text copy, with its value. */
export const tabData = (page: Page) =>
  page.evaluate(() => {
    const found = Object.entries(sessionStorage).filter(([key]) => /^pawkind-(demo-unsaved|draft-copy)/.test(key));
    return Object.fromEntries(found.map(([key, value]) => [key, JSON.parse(value)]));
  });

/** The save is good: one Draft with this story and the facts, and the tab has no data of it. */
export async function expectOneDraft(page: Page, locale: Loc, story: string) {
  await expectSaved(page, locale);
  const { title, need } = typed[locale];
  const { campaigns } = await readDemo(page);
  expect(campaigns).toMatchObject([{ id: addressId(page), status: "draft", animalName: facts.name, careNeed: facts.care, target: 41735.5, parts: { title, story, need } }]);
  expect(await tabData(page)).toEqual({});
}
