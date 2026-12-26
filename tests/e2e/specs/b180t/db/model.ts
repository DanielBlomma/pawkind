import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../../b19/login";
import { expectLabel, saveDraft } from "../../b28/steps";
import { holdJobs, release, runStub } from "../../b28t/hold";
import { editor } from "../../b180/editor";
import { panelOf } from "../../b180/suggestions";

type Member = { email: string; open: (locale: Loc) => Promise<unknown> };

/**
 * A new API draft of Luna, whose one AI draft job runs in the real worker with this reply of the model stub. waiting: while
 * the job waits. Gives the editor with the ready draft.
 */
export async function openWithReply(page: Page, locale: Loc, member: Member, reply: Parameters<typeof runStub>[1], waiting = async () => {}) {
  await member.open(locale);
  const kind = holdJobs(member.email);
  let id = "";
  try {
    id = await saveDraft(page, locale);
    await expect(page.getByText(texts[locale].AiDraft.waiting.title)).toBeVisible();
    await waiting();
    runStub(kind, reply);
  } finally {
    release(kind);
  }
  const { title, text } = texts[locale].AiDraft[reply === "warm" ? "ai" : "template"];
  await expectLabel(page, title, text);
  return { ...panelOf(page, locale), ...editor(page, locale), id, words: texts[locale].TextSuggestions };
}
