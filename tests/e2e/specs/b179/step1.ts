import { expect, type Page } from "@playwright/test";

import { expectSeen, tipsRegion } from "../b122t/see";
import { fill } from "../b12-new-helpers";
import { texts, type Loc } from "../b12t";

/** The parts of step 1 of a new campaign in one locale. */
export function step1(page: Page, locale: Loc) {
  const t = texts[locale];
  const main = page.getByRole("main");
  return {
    page,
    t,
    main,
    input: main.getByLabel(t.NewCampaign.photoLabel),
    preview: main.getByRole("img", { name: t.NewCampaign.photoPreview }),
    tips: tipsRegion(page, locale),
    busy: main.getByText(t.PhotoTips.busy, { exact: true }),
    live: main.locator('form div[aria-live="polite"]'),
    next: main.getByRole("button", { name: t.NewCampaign.continue }),
  };
}

export type Step1 = ReturnType<typeof step1>;

/** The user sees the preview and the three tips, and the live region has the file name and the tips as one text. */
export async function expectTips(s: Step1, name: string) {
  await expectSeen(s.preview);
  await expectSeen(s.tips);
  const texts = Object.values(s.t.PhotoTips.tips);
  await expect(s.tips.getByRole("listitem")).toHaveText(texts);
  for (const tip of await s.tips.getByRole("listitem").all()) await expectSeen(tip);
  await expect(s.live).toHaveText(fill(s.t.PhotoTips.announce, { name, tips: texts.join(" ") }));
  await expect(s.busy).toHaveCount(0);
}

/** The user sees the busy text, and no preview and no tips. The live region is empty. */
export async function expectBusy(s: Step1) {
  await expectSeen(s.busy);
  await expect(s.live).toHaveText("");
  await expect(s.preview).toHaveCount(0);
  await expect(s.tips).toHaveCount(0);
}
