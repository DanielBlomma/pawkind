import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { pictures } from "../b22t/picture";
import { discoverCard, openFromDiscover } from "../b66/public";
import { translatedTitle } from "./stub";

const APPROVED = { en: "The PawKind moderator approved this campaign.", ms: "Moderator PawKind telah meluluskan kempen ini." };

/**
 * A donor opens the campaign from Discover in each language: the name, the place, the photo, the approval note and no
 * Verified need label. The page in the other language has the note "Translated automatically" with a link to the
 * original; the link opens it.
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
  if (original === "en") await pictures(page, "k4");
  await page.locator(".campaign-translation").getByRole("link").click();
  await expect(page).toHaveURL(`/${original}/campaigns/${id}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
}
