import { expect } from "@playwright/test";

import { expectSeen } from "../../b158t/seen";
import { apiPage, fill, texts } from "../../b75/shelter";
import { pictures } from "../../b75t/proof";
import { test } from "../../consoleErrors";
import { expectNoAxe } from "../axe";
import { addTranslations, restore, setSource, shelter, translated } from "../translate";

test.beforeEach(restore);
test.afterAll(restore);

// B-148 criteria 1 and 5: the page in the other language shows the translation, and the link opens the original.
for (const [source, locale] of [["en", "ms"], ["ms", "en"]] as const) {
  test(`/${locale}: the translation of the ${source} texts, and the link opens the original`, async ({ page, request }) => {
    const { about, team } = await apiPage(request, shelter);
    const t = texts[locale];
    const notes = page.locator(".campaign-translation");
    setSource(source);
    addTranslations();
    await page.goto(`/${locale}/shelter/${shelter}`);
    await expect(page.locator(".shelter-about")).toHaveText(translated.about);
    await expect(page.locator(".team-role")).toHaveText(team.map(() => translated.role));
    await expect(page.locator(".team-text")).toHaveText(team.map(() => translated.text));
    await expect(notes).toHaveCount(team.length + 1);
    await expect(notes.first()).toContainText(fill(t.Campaign.translated, { language: t.Languages[source] }));
    await expectSeen(page.locator(".campaign-translation, .campaign-translation a"));
    await expectNoAxe(page);
    if (locale === "ms") await pictures(page, "k1");
    await notes.last().getByRole("link").click();
    await expect(page).toHaveURL(`/${source}/shelter/${shelter}#team`);
    await expect(page.locator(".shelter-about")).toHaveText(about ?? "");
    await expect(page.locator("#team")).toBeInViewport();
    await expect(notes).toHaveCount(0);
  });
}
