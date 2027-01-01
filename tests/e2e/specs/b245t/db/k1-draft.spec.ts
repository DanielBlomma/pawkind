import { expect } from "@playwright/test";

import { expectSeen } from "../../axeStates/seen";
import { test } from "../../b180/db/member";
import { openWithReply } from "../../b180t/db/model";
import { editor } from "../../b180/editor";
import { panelOf, stories } from "../../b180/suggestions";
import { cases, own, retype } from "../own";
import { expectSteady } from "../steady";
import { startTrack } from "../track";

/** K1: the AI draft arrives late, or it fails. The fields wait for it, so the focus is on the link below the panel. */
for (const { locale, size, name } of cases.slice(4)) {
  for (const reply of ["warm", "failed"] as const) {
    test(`K1 ${name}: the AI draft is ${reply}`, async ({ page, member }) => {
      test.setTimeout(120_000);
      await page.setViewportSize(size);
      const { t, main, field } = editor(page, locale);
      const { panel, texts } = panelOf(page, locale);
      const link = main.getByRole("link", { name: t.DraftEditor.backToDashboard });
      const [warm, standard] = stories(locale);
      const one = [reply === "warm" ? standard : warm];
      await openWithReply(page, locale, member, reply, async () => {
        await expectSeen(panel.getByText(t.TextSuggestions.waiting));
        for (const part of ["title", "story", "need"] as const) await expect(field(part)).toBeDisabled();
        await expect(texts).toHaveCount(0);
        await link.focus();
        await expect(link).toBeInViewport({ ratio: 1 });
        await startTrack(page);
      });
      await expect(texts).toHaveText(one);
      await expectSteady(page, "A", [], one);

      await expect(field("story")).toBeEnabled();
      await startTrack(page);
      await retype(page, "story", own[locale].story);
      await retype(page, "need", own[locale].need);
      await expect(texts).toHaveText([warm, standard], { timeout: 5000 });
      await expectSteady(page, "nc-need", one, [warm, standard]);
    });
  }
}
