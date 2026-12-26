import { expect } from "@playwright/test";

import { setWidth } from "../../axeStates/scan";
import { locales } from "../../b19/login";
import { saveStatus } from "../../b180/saved";
import { test } from "../../b180/db/member";
import { retype, words as own } from "../words";
import { scan } from "../scan";
import { failSaves } from "./failing";
import { openWithReply } from "./model";

/** K5 for an approved shelter: the wait for the AI, the text that the AI chose, and a failed save. */
for (const width of [1280, 390]) {
  for (const locale of locales) {
    test(`${width} px ${locale}: K5 the API editor has no serious axe issue in each state and theme`, async ({ page, member }) => {
      test.setTimeout(150_000);
      await setWidth(page, width);
      const s = await openWithReply(page, locale, member, "warm", () => scan(page));
      const end = failSaves(s.id);
      try {
        await retype(s.field("story"), own[locale].story);
        await expect(s.items.getByText(s.words.ai)).toBeVisible();
        await expect(saveStatus(page)).toHaveText(s.t.DraftEditor.saveStatus.failed);
        await scan(page);
      } finally {
        end();
      }
    });
  }
}
