import { expect } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { logIn, texts } from "../../b19/login";
import { sql } from "../../b28/db";
import { api } from "../../b26/db/campaigns";
import { sessionOf } from "../../b26/db/tester/records";
import { label } from "../../b72/db/bot";
import { expectSeen } from "../../donate/b21t/seen";
import { flagsOf } from "./flags";
import { CURL, fastScript } from "./script";
import { test } from "./sessions";

const t = texts.en.Moderation;

test("a member of a shelter does not get a fast flagged session", async ({ page, request, sessions, moderator }) => {
  const { session } = await fastScript(CURL, sessions);
  expect(await flagsOf(request, moderator, [session])).toHaveLength(1);
  const member = makeMember("paws-haven-kl");
  try {
    const answer = await request.get(`${api}/moderation/queue`, { headers: await sessionOf(member) });
    expect([answer.status(), (await answer.text()).includes(label(session))]).toEqual([403, false]);
    await logIn(page, member);
    await page.goto("/en/moderation");
    const main = page.getByRole("main");
    await expectSeen(main.getByText(t.notModerator));
    for (const hidden of [t.flagged.title, label(session)]) await expect(main).not.toContainText(hidden);
  } finally {
    sql("DELETE FROM members WHERE email = :email", { email: member.email });
  }
});
