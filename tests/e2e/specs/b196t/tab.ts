import { expect, type Page } from "@playwright/test";

import { expectSaved } from "../b180/saved";
import type { Loc } from "../b12t";
import { readDemo } from "../demoStore";
import { filler } from "./storage";
import { facts, typed } from "./words";

export const unsavedKey = "pawkind-demo-unsaved";

/** The id of the draft in the address of the page. */
export const addressId = (page: Page) => /\/shelters\/drafts\/([0-9a-f-]{36})$/.exec(page.url())?.[1];

/** All data of the tab, without the filler keys and the anonymous session id of the tab (B-72), which each page can add. */
export const tabData = (page: Page) =>
  page.evaluate((name) => {
    const found = Object.entries(sessionStorage).filter(([key]) => !key.startsWith(name) && key !== "pawkind-visit");
    return Object.fromEntries(found.map(([key, value]) => [key, JSON.parse(value)]));
  }, filler);

/** The save is good: one Draft with this id, this story and the facts, at its address, and the tab has no data of it. */
export async function expectOneDraft(page: Page, locale: Loc, story: string, id = addressId(page)) {
  await expectSaved(page, locale);
  expect(id).toBeTruthy();
  expect(addressId(page)).toBe(id);
  const { title, need } = typed[locale];
  const { campaigns } = await readDemo(page);
  expect(campaigns).toMatchObject([{ id, status: "draft", animalName: facts.name, careNeed: facts.care, target: 41735.5, parts: { title, story, need } }]);
  expect(await tabData(page)).toEqual({});
}
