import { expect } from "@playwright/test";

import { locales } from "../../b19/login";
import { test } from "../../consoleErrors";
import { deleteTestDonations } from "../../donate/db";
import { factsOf } from "../facts";
import { expectFile } from "../file";
import { milo, openDemo, sizes } from "../kit";
import { push } from "../push";
import { record } from "../record";
import { donate } from "./donate";

// B-143 K2 (tester), demo shelter: the kit is open. A donor gives RM 20 on the screen in another tab. The next push gives
// a file with the new progress, with no new page load.
for (const locale of locales) {
  test(`k2 donation /${locale}: the next file has the progress after a donation on the screen`, async ({ page }) => {
    try {
      await record(page);
      const kit = await openDemo(page, locale);
      const before = await factsOf(page, milo, locale);
      await expectFile(page, await push(page, kit, "square", locale), "square", before);
      await donate(page, milo, locale);
      const after = await factsOf(page, milo, locale);
      expect(after.raised).toBe(before.raised + 20);
      for (const size of sizes) await expectFile(page, await push(page, kit, size, locale), size, after);
    } finally {
      deleteTestDonations();
    }
  });
}
