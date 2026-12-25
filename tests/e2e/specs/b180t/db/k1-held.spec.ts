import { expect } from "@playwright/test";

import { locales } from "../../b19/login";
import { saveStatus } from "../../b180/saved";
import { test } from "../../b180/db/member";
import { expectLive, recordFrames } from "../frames";
import { holdSaves } from "../saves";
import { typeAll, words } from "../words";
import { expectStored, openApi, storiesOf } from "./draft";

/** K1 for an approved shelter: the preview changes with each key, while the API has no answer to a save. */
for (const locale of locales) {
  test(`${locale}: K1 each key changes the preview of the API draft, while the saves wait`, async ({ page, member }) => {
    test.setTimeout(90_000);
    const e = await openApi(page, locale, member);
    const saves = await holdSaves(page);
    await recordFrames(page);
    const keys = await typeAll(e, locale);
    await expectLive(page, page.url(), keys);
    expect(storiesOf(e.id)).toHaveLength(1);
    await expect(saveStatus(page)).toHaveText(e.t.DraftEditor.saveStatus.saving);
    await saves.free();
    await expect(saveStatus(page)).toHaveText(e.t.DraftEditor.saveStatus.saved);
    await expectStored(e.id, words[locale].story);
  });
}
