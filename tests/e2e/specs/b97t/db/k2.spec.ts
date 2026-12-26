import { expect } from "@playwright/test";

import { locales } from "../../b19/login";
import { logInModerator } from "../../b26/moderator";
import { label } from "../../b72/db/bot";
import { flagsOf } from "./flags";
import { heading, headingsOf, itemOf } from "./queuePage";
import { botAndDonor, test } from "./sessions";
import { expectShown } from "./shown";
import { storedEvents } from "./stored";

/** B-97 criterion 2 (old behaviour): the slower script shows that the model runs. The normal donor gets no flag. */
test("k2: the normal donor session of bots.py is not in the queue", async ({ page, request, sessions, moderator }) => {
  const { bot, donor } = botAndDonor(sessions);
  const events = await storedEvents(donor, 3);
  expect(events.map((event) => [event.kind, event.agent, Math.round(event.at - events[0].at)])).toEqual([
    ["click", "browser", 0],
    ["donation", "browser", 40],
    ["share", "browser", 65],
  ]);
  const flags = await flagsOf(request, moderator, [bot, donor]);
  expect(flags.map((item) => item.session)).toEqual([label(bot)]);

  await logInModerator(page, "en", moderator);
  for (const locale of locales) {
    expect(await headingsOf(page, locale, [bot, donor])).toEqual([heading(locale, bot)]);
    await expect(page.getByRole("main")).not.toContainText(label(donor));
    await expectShown(page, itemOf(page, locale, bot).locator("h3, dd"), locale === "en" ? "k2" : "k2-ms");
  }
});
