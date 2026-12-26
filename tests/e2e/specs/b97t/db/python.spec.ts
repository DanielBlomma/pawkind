import { expect } from "@playwright/test";

import { logInModerator } from "../../b26/moderator";
import { SCRIPT_UA } from "../../b72/db/bot";
import { flagsOf } from "./flags";
import { heading, headingsOf } from "./queuePage";
import { fastScript } from "./script";
import { test } from "./sessions";

test("30 fast events of python-requests are in the queue", async ({ page, request, sessions, moderator }) => {
  const { session } = await fastScript(SCRIPT_UA, sessions);
  expect((await flagsOf(request, moderator, [session])).map((item) => item.events)).toEqual([30]);
  await logInModerator(page, "en", moderator);
  expect(await headingsOf(page, "en", [session])).toEqual([heading("en", session)]);
});
