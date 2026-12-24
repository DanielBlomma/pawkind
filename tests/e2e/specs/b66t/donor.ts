import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { pictures } from "../b22t/picture";
import { expectSeen } from "../b158t/seen";
import { discoverCard, openFromDiscover } from "../b66/public";
import { translatedTitle } from "./stub";

const APPROVED = { en: "The PawKind moderator approved this campaign.", ms: "Moderator PawKind telah meluluskan kempen ini." };

/**
 * A donor opens the campaign from Discover in en and ms: name, place, photo, approval note, no Verified need label.
 * The page in the other language shows the note "Translated automatically" with a link that opens the original.
 */
export async function donorSees(page: Page, original: Loc, id: string, title: string, stories: Record<Loc, string>) {
  const other = original === "en" ? "ms" : "en";
  for (const locale of [original, other] as const) {
    const t = texts[locale];
    const main = page.getByRole("main");
    const note = page.locator(".campaign-translation");
    await expect((await discoverCard(page, locale, id)).getByText(t.Labels.verifiedNeed)).toHaveCount(0);
    await openFromDiscover(page, locale, id, locale === original ? title : translatedTitle(title, original));
    await expect(main).toContainText(stories[locale]);
    await expect(main).toContainText(APPROVED[locale]);
    await expect(main.getByText(t.Labels.verifiedNeed)).toHaveCount(0);
    if (locale === original) await expect(note).toHaveCount(0);
  }
  await expect(page.locator(".campaign-translation")).toContainText(
    texts[other].Campaign.translated.replace("{language}", texts[other].Languages[original]),
  );
  await expectSeen(page.locator(".campaign-translation, .campaign-translation a"));
  if (original === "en") await pictures(page, "k4");
  await page.locator(".campaign-translation").getByRole("link").click();
  await expect(page).toHaveURL(`/${original}/campaigns/${id}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
}
