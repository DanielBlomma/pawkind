import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { logInModerator } from "../../b26/moderator";
import { label } from "../../b72/db/bot";
import { flagsOf } from "./flags";
import { heading, headingsOf } from "./queuePage";
import { CURL, fastScript } from "./script";
import { test } from "./sessions";
import { span, storedEvents } from "./stored";

// The Desktop Chrome device sends a normal Chrome user agent, not HeadlessChrome.
test("a donor in the app who clicks one campaign two times fast is not in the queue", async ({ page, request, sessions, moderator }) => {
  await page.goto("/en/campaigns/milo-vaccines");
  const donate = page.getByRole("main").getByRole("link", { name: "Donate to Milo" });
  await donate.dblclick();
  await expect(page).toHaveURL(/\/en\/campaigns\/milo-vaccines\/donate$/);
  const donor = (await page.evaluate(() => sessionStorage.getItem("pawkind-visit"))) ?? "";
  sessions.push(donor);
  const clicks = await storedEvents(donor, 2);
  expect(clicks.map((row) => [row.kind, row.campaign, row.agent])).toEqual(Array(2).fill(["click", "milo-vaccines", "browser"]));
  expect(span(clicks)).toBeLessThan(1);

  const { session: fast } = await fastScript(CURL, sessions);
  expect((await flagsOf(request, moderator, [donor, fast])).map((item) => item.session)).toEqual([label(fast)]);
  await logInModerator(page, "en", moderator);
  expect(await headingsOf(page, "en", [donor, fast])).toEqual([heading("en", fast)]);
  await expect(page.getByRole("main")).not.toContainText(label(donor));
  await expect(page.getByRole("heading", { level: 2, name: texts.en.Moderation.flagged.title })).toBeVisible();
});
