import { expect } from "@playwright/test";

import { locales } from "../../b19/login";
import { expectSaved, saveStatus } from "../../b180/saved";
import { test } from "../../b180/db/member";
import { panelOf, stories } from "../../b180/suggestions";
import { holdSaves } from "../saves";
import { expectSoon, watchPanel } from "../watch";
import { retype, words } from "../words";
import { expectStored, openApi, storiesOf } from "./draft";
import { aiWork } from "./starts";

/** K2 with no model key: a push while the save of the own text is on its way. Two pauses and a push start no AI draft. */
for (const locale of locales) {
  test(`${locale}: K2 a push during a slow save keeps the pushed text, and the own text comes back`, async ({ page, member }) => {
    test.setTimeout(90_000);
    const { t, field, id } = await openApi(page, locale, member);
    const p = panelOf(page, locale);
    const [group, own] = [stories(locale), words[locale].story];
    const before = aiWork(member.email);
    const saves = await holdSaves(page);
    await expect(p.texts).toHaveText([group[0]]);
    await watchPanel(page, group);
    await retype(field("story"), own);
    await expectSoon(page);
    await expect(p.items.getByText(p.t.template)).toHaveCount(2);
    await saves.arrived(1);
    await p.use.click();
    await expect(saveStatus(page)).toHaveText(t.DraftEditor.saveStatus.saving);
    await saves.free();
    await expectSaved(page, locale);
    await expectStored(id, group[0]);
    expect(storiesOf(id)).toEqual([group[1], own, group[0]]);
    await page.reload();
    await expect(field("story")).toHaveValue(group[0]);

    await retype(field("story"), own);
    await expect(p.texts).toHaveText(group);
    await p.use.click();
    await p.panel.getByRole("button", { name: p.t.back }).click();
    await expect(field("story")).toHaveValue(own);
    await expectStored(id, own);
    expect(aiWork(member.email)).toEqual(before);
  });
}
