import { expect } from "@playwright/test";

import { makeMember, removeModerator } from "../../b19/accounts";
import { locales } from "../../b19/login";
import { test } from "../../consoleErrors";
import { sessionOf } from "../../b26/db/tester/records";
import { logInModerator } from "../../b26/moderator";
import { flaggedOf } from "./api";
import { label } from "./bot";
import { burst } from "./burst";
import { expectFlagged } from "./flagged";
import { removeVisits } from "./visits";

/** B-72 k3, B-97: a script at full speed is flagged. The reason never shows the maximum rate of 60 as an exact number. */
test("k3: a scripted bot session at full speed is in the queue with its reason", async ({ page, request, baseURL }) => {
  const moderator = makeMember(null);
  const sessions: string[] = [];
  try {
    const session = label(await burst(baseURL ?? "", sessions));
    expect(await flaggedOf(request, await sessionOf(moderator))).toContain(session);
    await logInModerator(page, "en", moderator);
    for (const locale of locales) await expectFlagged(page, locale, session);
  } finally {
    removeVisits(sessions);
    removeModerator(moderator);
  }
});
