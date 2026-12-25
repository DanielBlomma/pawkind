import { expect, type Page } from "@playwright/test";

import type { Loc } from "../b12t";
import { expectSaved } from "../b180/saved";
import { panelOf, stories } from "../b180/suggestions";
import { expectNoSideScroll, expectPlace, openDemo } from "./draft";
import { expectSoon, watchPanel } from "./watch";
import { retype, words } from "./words";

/** The shelter types its own story in a demo draft, and the new group of suggestions comes soon after the last key. */
export async function typeForGroup(page: Page, locale: Loc) {
  const e = await openDemo(page, locale);
  const p = panelOf(page, locale);
  const [group, own] = [stories(locale), words[locale].story];
  await expect(p.texts).toHaveText([group[0]]);
  await watchPanel(page, group);
  await retype(e.field("story"), own);
  const ms = await expectSoon(page);
  await expect(p.texts).toHaveText(group);
  await expect(e.field("story")).toHaveValue(own);
  await expectPlace(page, (await e.field("story").boundingBox())!, (await p.panel.boundingBox())!);
  await expectNoSideScroll(page);
  return { ...p, ...e, group, own, ms, words: p.t };
}

/** After one push, the text is in the field and the preview, the focus is in the field, and the draft is saved. */
export async function expectAccepted(page: Page, locale: Loc, { field, preview }: Pick<Awaited<ReturnType<typeof openDemo>>, "field" | "preview">, text: string) {
  await expect(field("story")).toHaveValue(text);
  await expect(field("story")).toBeFocused();
  await expect(preview.getByText(text, { exact: true })).toBeVisible();
  await expectSaved(page, locale);
}
