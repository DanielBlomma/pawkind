import { randomUUID } from "node:crypto";

import { expect, request as fresh } from "@playwright/test";

import { locales } from "../../b19/login";
import { donorSees } from "../../b32/donor";
import { member } from "../../b62t/api";
import { test } from "../../consoleErrors";
import { call, newDraft, own } from "../api";
import { drop, updatesWith } from "../records";

// B-32 criterion 1: the API keeps no update without the approval of a member, so no donor sees it.
for (const locale of locales) {
  test(`${locale}: the API refuses an update without approval, and no donor sees it`, async ({ request, browser }) => {
    const text = `Not approved ${randomUUID()}`;
    const [selangor, paws] = [await member(request, "selangor-stray-care"), await member(request, "paws-haven-kl")];
    const bella = `${own("bella-leg-surgery")}/updates`;
    for (const approved of [undefined, false, "true", 1, null, "yes"]) {
      const answer = await call(request, bella, selangor, { locale, text, approved });
      expect(answer.status, `approved: ${JSON.stringify(approved)}`).toBe(422);
    }
    const ok = { locale, text, approved: true };
    expect((await call(await fresh.newContext(), bella, undefined, ok)).status).toBe(401);
    expect((await call(request, bella, paws, ok)).status).toBe(403);
    const draft = await newDraft(request, selangor, "Needs an eye check.", "letter.pdf");
    try {
      expect((await call(request, `${own(draft)}/updates`, selangor, ok)).status).toBe(409);
      expect(updatesWith(text)).toBe(0);
    } finally {
      drop(draft);
    }
    for (const other of locales) expect(await donorSees(browser, other)).not.toContain(text);
  });
}
