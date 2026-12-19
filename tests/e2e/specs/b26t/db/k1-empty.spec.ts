import { execFileSync } from "node:child_process";

import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { api } from "../../b26/db/campaigns";
import { logInModerator } from "../../b26/moderator";
import { sessionOf } from "../records";
import { snap } from "../shots";

type Item = { id: string };
const apiDir = new URL("../../../../../services/api", import.meta.url).pathname;
// The seed puts the seed campaign in review back (a moderator decision changed it).
test.afterAll(() => execFileSync("uv", ["run", "python", "-m", "app.seed"], { cwd: apiDir, stdio: "pipe" }));

/** B-26 criterion 1, edge case: when no item waits for a decision, the queue says that it is empty (en and ms). */
test("k1: the empty review queue says that nothing waits", async ({ page, request }) => {
  const account = await logInModerator(page);
  const headers = await sessionOf(account);
  const queue = await (await request.get(`${api}/moderation/queue`, { headers })).json();
  const decide = (path: string, data?: object) => request.post(`${api}/moderation/${path}`, { headers, data });
  const answers = [
    ...queue.shelters.map((s: Item) => decide(`shelters/${s.id}/approve`)),
    ...queue.reported.map((c: Item) => decide(`campaigns/${c.id}/approve`)),
    ...queue.campaigns.map((c: Item) => decide(`campaigns/${c.id}/reject`, { reason: "E2E: an empty queue." })),
  ];
  for (const answer of await Promise.all(answers)) expect(answer.status()).toBe(204);

  for (const locale of ["en", "ms"] as const) {
    await page.goto(`/${locale}/moderation`);
    const main = page.getByRole("main");
    await expect(main.getByText(texts[locale].Moderation.empty)).toBeVisible();
    await expect(main.locator(".moderation-item, h2")).toHaveCount(0);
  }
  await page.goto("/en/moderation");
  await snap(page, "k1-empty-queue");
});
