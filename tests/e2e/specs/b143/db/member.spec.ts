import { expect } from "@playwright/test";

import { noSeriousIssue } from "../../b139t/axeThemes";
import { test } from "../../b139t/db/fixture";
import { published } from "../../b139t/db/publish";
import { kitOf } from "../../b139t/kit";
import { shot } from "../../b139t/shots";
import { texts } from "../../b19/login";
import { scrollWidth } from "../../sponsorDashboardSteps";
import { bothSizes } from "../box";
import { cases } from "../cases";
import { openImages } from "../download";
import { expectDownload } from "../downloadNow";
import { serveModules } from "../modules";
import { partOf } from "../part";
import { donate } from "./donate";

const photo = { en: "A photo of Luna from the shelter", ms: "Foto Luna daripada pusat perlindungan" };

/** B-143 criteria 1, 2 and 4: a donation after the kit opens is in the file, with the photo of the shelter. */
test("a member downloads the two images with the photo and the progress of now", async ({ page, moderator }, info) => {
  test.setTimeout(300_000);
  const id = await published(page, moderator);
  await serveModules(page);
  let raised = 0;
  for (const { locale, width } of cases) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(`/${locale}/shelters`);
    const kit = kitOf(page, `own-campaign-${id}`);
    const title = await page.locator(`[id="own-campaign-${id}"]`).innerText();
    await openImages(kit, locale, photo[locale]);
    for (const size of bothSizes) {
      raised += await donate(page, id);
      await expectDownload(page, kit, size, locale, { id, animal: "Luna", title, raised }, info);
    }
    expect(await scrollWidth(page)).toBeLessThanOrEqual(0);
    await noSeriousIssue(page, kit, partOf(kit, "square", locale).note, texts[locale].ShareKit.image.square.done);
  }
  await shot(page, "k2", kitOf(page, `own-campaign-${id}`));
});
