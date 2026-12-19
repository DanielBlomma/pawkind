import { expect } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { saveLunaFrom } from "../../b19/drafts";
import { texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { api } from "../../b26/db/campaigns";
import { waitingShelter } from "../../b26/shelter";
import { sessionOf, state } from "../records";
import { snap } from "../shots";

const why = "The registration number is not valid.";

/** B-65 (#2662): the campaign preview of a rejected shelter shows the rejected status, not "Waiting for review". */
test("b65: a rejected shelter sees the rejected status in the campaign preview, in en and ms", async ({ browser, request }) => {
  const { member: page, shelter } = await waitingShelter(browser);
  const headers = await sessionOf(makeMember(null));
  const id = state("shelter", shelter.name).id;
  expect((await request.post(`${api}/moderation/shelters/${id}/reject`, { headers, data: { reason: why } })).status()).toBe(204);
  await page.reload();
  await saveLunaFrom(page);
  await expect(page).toHaveURL("/en/shelters");
  await page.getByRole("main").getByRole("link", { name: "Edit draft" }).click();
  await expect(page).not.toHaveURL("/en/shelters");
  for (const locale of ["en", "ms"] as const) {
    const { DraftEditor: d, Shelter: s } = texts[locale];
    if (locale === "ms") await page.getByRole("banner").getByRole("link", { name: "Bahasa Melayu" }).click();
    const main = page.getByRole("main");
    await main.getByRole("button", { name: d.preview }).click();
    await expect(main.getByRole("article")).toBeVisible();
    await snap(page, `b65-${locale}`);
    await expect(main.getByRole("button", { name: d.approve })).toHaveCount(0);
    await expect(main).not.toContainText(s.waiting);
    await expect(main).not.toContainText(s.waitingText);
    await expect(main.getByRole("alert").filter({ hasText: s.rejected })).toContainText(s.rejectedText);
  }
});
