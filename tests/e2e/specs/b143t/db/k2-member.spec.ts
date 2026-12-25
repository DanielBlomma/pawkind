import { expect } from "@playwright/test";

import { test } from "../../b139t/db/fixture";
import { published } from "../../b139t/db/publish";
import { shot } from "../../b139t/shots";
import { locales } from "../../b19/login";
import { setTranslation } from "../../b66/db";
import { expectOnPage, factsOf } from "../facts";
import { expectFile } from "../file";
import { openImages, sizes } from "../kit";
import { push } from "../push";
import { record } from "../record";
import { testPhoto } from "../testPhoto";
import { donate } from "./donate";

const english = { name: "Eye surgery for Luna", purpose: "Surgery", story: "Luna needs surgery." };

// B-143 K1 and K2 (tester), a member: the shelter uploads a WebP photo and the moderator approves. After a donation in
// another tab, the next push gives the new progress with no new page load.
test("k2 member: the files have the approved facts, and the progress of now", async ({ page, moderator }) => {
  test.setTimeout(300_000);
  await record(page);
  const id = await published(page, moderator, await testPhoto(page, { type: "image/webp", width: 1200, height: 500 }));
  setTranslation(id, "en", english);
  for (const locale of locales) {
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(`/${locale}/shelters`);
      const kit = await openImages(page, `own-campaign-${id}`, locale);
      const before = await factsOf(page, id, locale);
      expect(before.title === english.name).toBe(locale === "en");
      await expectFile(page, await push(page, kit, "square", locale, "Luna"), "square", before);
      await donate(page, id, locale);
      const after = await factsOf(page, id, locale);
      expect(after.raised).toBe(before.raised + 20);
      for (const size of sizes) await expectFile(page, await push(page, kit, size, locale, "Luna"), size, after);
      if (locale === "ms" && width === 390) await shot(page, "k2", kit);
      await expectOnPage(page, id, locale, after);
    }
  }
});
