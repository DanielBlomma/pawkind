import { expect } from "@playwright/test";

import { locales } from "../../b19/login";
import { test } from "../../consoleErrors";
import { snap } from "../../b26/db/tester/shots";
import { logInModerator } from "../../b26/moderator";
import { expectNoScroll } from "../../donate/b21t/seen";
import { IP, bot, script } from "./bot";
import { clearEvents } from "./db";
import { donor } from "./donor";
import { expectOnlyBot } from "./queue";
import { visits } from "./visits";

test.use({ extraHTTPHeaders: { "x-forwarded-for": IP } });

/** B-72 criterion 3: a script posts 12 clicks, one each second; a donor donates in the app. Only the script is flagged. */
test("k3: a scripted bot session is in the queue with its reason; a normal donor session is not", async ({
  page,
  baseURL,
}) => {
  clearEvents();
  const context = await script(baseURL ?? "");
  const session = await bot(context, 12, 1000);
  await context.dispose();
  await expect.poll(() => visits(session).rows.length).toBe(12);
  const normal = await donor(page);
  await logInModerator(page);
  for (const locale of locales) {
    await expectOnlyBot(page, locale, session, normal);
    await page.setViewportSize({ width: 390, height: 900 });
    await expectNoScroll(page, 390);
    await snap(page, locale === "en" ? "k3" : "k3-ms");
  }
});
