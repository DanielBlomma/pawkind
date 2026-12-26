import { expect, type Page } from "@playwright/test";

import { photo, texts, type Loc } from "./b12t";
import { expectAdviceOnly, expectSeen, tipsRegion } from "./b122t/see";

/** Step 1 of a new campaign with a photo: the tips are three points or fewer, with no score and no control (B-179). */
export async function checkTips(page: Page, locale: Loc) {
  const [t, main] = [texts[locale], page.getByRole("main")];
  await page.goto(`/${locale}/shelters/new`);
  await main.getByLabel(t.NewCampaign.photoLabel).setInputFiles(await photo(page));
  const tips = tipsRegion(page, locale);
  await expect(tips.getByRole("listitem")).toHaveText(Object.values(t.PhotoTips.tips));
  expect(await tips.getByRole("listitem").count()).toBeLessThanOrEqual(3);
  await expect(tips).toContainText(t.PhotoTips.intro);
  await expectAdviceOnly(tips);
  await expectSeen(tips);
  await expect(main.getByRole("img", { name: t.NewCampaign.photoPreview })).toBeVisible();
}
