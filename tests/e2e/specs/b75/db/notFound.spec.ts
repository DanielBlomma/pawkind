import { expect, request as requests } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { sessionOf } from "../../b26/db/tester/records";
import { signUp } from "../../b62t/api";
import { test } from "../../consoleErrors";
import { api, texts } from "../shelter";

// The pages of the two shelters are 404 documents. consoleErrors removes only their native 404 messages.
test.use({ document404: true });

// B-75 criterion 2: a waiting or rejected shelter has no public page (404), in the API and in the web app.
test("a waiting shelter and a rejected shelter give the 404 page of the app", async ({ page, request }) => {
  const waiting = await signUp(await requests.newContext());
  const rejected = await signUp(await requests.newContext());
  const moderator = await sessionOf(makeMember(null));
  const decision = await request.post(`${api}/moderation/shelters/${rejected.id}/reject`, {
    headers: moderator,
    data: { reason: "Not a shelter." },
  });
  expect(decision.status()).toBe(204);
  for (const id of [waiting.id, rejected.id]) {
    expect((await request.get(`${api}/shelter-pages/${id}`)).status()).toBe(404);
    for (const locale of ["en", "ms"] as const) {
      const answer = await page.goto(`/${locale}/shelter/${id}`);
      expect(answer?.status(), `${locale} ${id}`).toBe(404);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(texts[locale].NotFound.title);
    }
  }
});
