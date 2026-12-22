import { expect } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { logIn, texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { api } from "../../b26/db/campaigns";
import { sessionOf } from "../../b26/db/tester/records";
import { snap } from "../../b26/db/tester/shots";
import { flaggedOf } from "./api";
import { bot, label, script } from "./bot";
import { clearEvents } from "./db";

const t = texts.en.Moderation;

test("k3: a shelter member sees no flagged session, in the page and in the API", async ({ page, request, baseURL }) => {
  clearEvents();
  const context = await script(baseURL ?? "");
  const session = await bot(context, 12, 1000);
  await context.dispose();
  const moderator = await sessionOf(makeMember(null));
  expect(await flaggedOf(request, moderator)).toEqual([label(session)]);
  const member = makeMember("paws-haven-kl");
  const answer = await request.get(`${api}/moderation/queue`, { headers: await sessionOf(member) });
  expect([answer.status(), (await answer.text()).includes(label(session))]).toEqual([403, false]);
  await logIn(page, member);
  await page.goto("/en/moderation");
  const main = page.getByRole("main");
  await expect(main.getByText(t.notModerator)).toBeVisible();
  for (const hidden of [t.flagged.title, label(session)]) await expect(main).not.toContainText(hidden);
  await snap(page, "k3-member");
});
