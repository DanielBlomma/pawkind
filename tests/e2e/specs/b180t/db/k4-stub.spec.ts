import { expect } from "@playwright/test";

import { locales } from "../../b19/login";
import { draftJob } from "../../b28/db";
import { shots, writeShots } from "../../b144t/shots";
import { expectSaved } from "../../b180/saved";
import { test } from "../../b180/db/member";
import { stories } from "../../b180/suggestions";
import { retype } from "../words";
import { openWithReply } from "./model";
import { replies } from "./replies";

const typed = { en: "Luna from Penang had 3 operations.", ms: "Luna dari Penang menjalani 3 pembedahan." };

for (const [i, [name, reply]] of Object.entries(replies).entries()) {
  const locale = locales[i % 2];
  // The panel has only the two fixed texts with the facts of Luna, also after the shelter types other facts.
  test(`${locale}: K4 the model stub replies with ${name}, and no suggestion has the new fact`, async ({ page, member }) => {
    test.setTimeout(90_000);
    const { id, field, panel, texts, items, words, preview } = await openWithReply(page, locale, member, `reply:${reply}`);
    expect(draftJob(id)).toEqual([["succeeded", "template", "rejected", "draft-v1"]]);
    await expect(field("story")).toHaveValue(stories(locale)[1]);
    await expect(texts).toHaveText([stories(locale)[0]]);
    await retype(field("story"), typed[locale]);
    await expect(texts).toHaveText(stories(locale));
    await expect(items.getByText(words.template)).toHaveCount(2);
    await expect(items.getByText(words.ai)).toHaveCount(0);
    await expect(panel).not.toContainText(/Penang|blind|\bMax\b|900|pembedahan/i);
    await field("story").fill(".");
    await expect(preview).not.toContainText(/Penang|blind|\bMax\b|900/i);
    await expectSaved(page, locale);
    writeShots(i < 2 ? `k4-stub-${locale}` : `k4-stub-${i + 1}`, await shots({ page }, panel));
  });
}
