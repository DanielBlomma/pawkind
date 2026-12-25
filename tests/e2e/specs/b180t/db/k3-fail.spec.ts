import { expect } from "@playwright/test";

import { locales } from "../../b19/login";
import { sendButton } from "../../b22/send";
import { stored } from "../../b22t/db";
import { proof } from "../../b12t-proof";
import { expectSaved, saveStatus } from "../../b180/saved";
import { test } from "../../b180/db/member";
import { words } from "../words";
import { failSaves } from "./failing";
import { expectStored, lastParts, openApi, storiesOf } from "./draft";

/** K3: the API gives an error for each save. The text stays, also after a reload. Then the next change or Send saves it. */
for (const locale of locales) {
  for (const then of ["change", "send"]) {
    test(`${locale}: K3 the API fails during the automatic save, then a ${then} keeps the text`, async ({ page, member }) => {
      test.setTimeout(90_000);
      const { t, field, id } = await openApi(page, locale, member);
      const send = await sendButton(page, locale);
      const { story } = words[locale];
      const failed = () => expect(saveStatus(page)).toHaveText(t.DraftEditor.saveStatus.failed);
      const end = failSaves(id);
      try {
        await field("story").fill(story);
        await failed();
        await expect(field("story")).toBeEnabled();
        await proof(page, `k3-failed-${locale}`);
        await page.reload();
        await expect(field("story")).toHaveValue(story);
        await failed();
        expect(storiesOf(id)).toHaveLength(1);
      } finally {
        end();
      }
      if (then === "change") {
        await field("story").press("End");
        await field("story").pressSequentially(" 2");
        await expectSaved(page, locale);
        return expectStored(id, `${story} 2`);
      }
      await sendButton(page, locale);
      await send.click();
      await expect(page).toHaveURL(`/${locale}/shelters`);
      expect([stored(id).status, lastParts(id).story]).toEqual(["in_review", story]);
    });
  }
}
