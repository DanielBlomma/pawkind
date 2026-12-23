import { expect, request as requests } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { sessionOf } from "../../b26/db/tester/records";
import { signUp } from "../../b62t/api";
import { approve } from "../../b62t/review";
import { api, locales, texts } from "../../b75/shelter";
import { test } from "../../consoleErrors";
import { pictures } from "../proof";

test.use({ document404: true });

// B-75 criterion 2: a waiting shelter, a rejected shelter and an unknown id have no page: 404 in the API and the 404
// page of the app in en and ms, and no row in the list. After the approval, the waiting shelter has its page.
test("a waiting, a rejected and an unknown shelter give 404, and the approval gives the page", async ({ page, request }) => {
  const waiting = await signUp(await requests.newContext());
  const rejected = await signUp(await requests.newContext());
  const data = { reason: "Not a shelter." };
  const headers = await sessionOf(makeMember(null));
  expect((await request.post(`${api}/moderation/shelters/${rejected.id}/reject`, { headers, data })).status()).toBe(204);
  const list: { id: string }[] = await (await request.get(`${api}/shelter-pages`)).json();
  for (const id of [waiting.id, rejected.id, "no-such-shelter"]) {
    expect((await request.get(`${api}/shelter-pages/${id}`)).status(), id).toBe(404);
    expect(list.map((s) => s.id)).not.toContain(id);
    for (const locale of locales) {
      expect((await page.goto(`/${locale}/shelter/${id}`))?.status(), `${locale} ${id}`).toBe(404);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(texts[locale].NotFound.title);
    }
  }
  await page.goto(`/en/shelter/${waiting.id}`);
  await pictures(page, "k2-404");
  approve(waiting.id);
  expect((await page.goto(`/en/shelter/${waiting.id}`))?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).not.toHaveText(texts.en.NotFound.title);
});
