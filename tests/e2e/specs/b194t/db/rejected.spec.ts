import { expect } from "@playwright/test";

import { logInAs } from "../../axeStates/users";
import { post, withSession } from "../../donate/b138/shelters";
import { donateSteps, expectNotFound } from "../notFound";
import { test } from "../published";

// B-194: the steps of a public campaign close when the moderator rejects it after a report. No step stays in a cache.
test.use({ document404: true });
test("a public campaign that the moderator rejects gives 404 on each step", async ({ page, shown, moderator }) => {
  const { id } = shown.en;
  for (const step of donateSteps) expect((await page.goto(`/en/campaigns/${id}/${step}`))?.status(), step).toBe(200);
  await withSession(async (session) => {
    await post(session, `/campaigns/${id}/reports`, { reason: "wrong_facts" });
    await logInAs(session, moderator, "moderator");
    await post(session, `/moderation/campaigns/${id}/reject`, { reason: "The report is correct." });
  });
  await expectNotFound(page, "en", id, donateSteps);
});
