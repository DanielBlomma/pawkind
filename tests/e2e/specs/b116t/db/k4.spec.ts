import { expect, request as requests } from "@playwright/test";

import { proof } from "../../b12t-proof";
import { locales } from "../../b19/login";
import { test } from "../../consoleErrors";
import { logInModerator } from "../../b26/moderator";
import { expectNoScroll } from "../../donate/b21t/seen";
import { newAddress } from "../../b115t/db/count";
import { SCRIPT_UA, bot } from "../../b72/db/bot";
import { clearEvents } from "../../b72/db/db";
import { donor } from "../../b72/db/donor";
import { expectOnlyBot } from "../../b72/db/queue";
import { visits } from "../../b72/db/visits";

/** B-116 K4: with the event limit, a script (12 clicks, one each second) is still flagged; a donor is not. */
test("B-116 K4: the queue still shows the flag of a scripted session, and not of a donor", async ({ page, baseURL }) => {
  clearEvents();
  const [script, browser] = [newAddress(), newAddress()];
  const context = await requests.newContext({ baseURL, userAgent: SCRIPT_UA, extraHTTPHeaders: { "x-forwarded-for": script } });
  const session = await bot(context, 12, 1000);
  await context.dispose();
  await expect.poll(() => visits(session).rows.length).toBe(12);
  await page.setExtraHTTPHeaders({ "x-forwarded-for": browser });
  const normal = await donor(page);
  await logInModerator(page);
  for (const locale of locales) {
    await expectOnlyBot(page, locale, session, normal);
    for (const hidden of [script, browser]) await expect(page.getByRole("main")).not.toContainText(hidden);
    if (locale === "en") await proof(page, "k4");
    await page.setViewportSize({ width: 390, height: 900 });
    await expectNoScroll(page, 390);
    await page.setViewportSize({ width: 1280, height: 720 });
  }
});
