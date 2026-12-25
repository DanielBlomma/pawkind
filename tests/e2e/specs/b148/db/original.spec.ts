import { expect } from "@playwright/test";

import { expectSeen } from "../../b158t/seen";
import { apiPage, fill, texts } from "../../b75/shelter";
import { pictures } from "../../b75t/proof";
import { test } from "../../consoleErrors";
import { expectNoAxe } from "../axe";
import { restore, setSource, shelter } from "../translate";

test.beforeEach(restore);
test.afterAll(restore);

// B-148 criteria 2 and 5: no good translation, so the page in the other language shows the original with the note.
for (const [source, locale] of [["en", "ms"], ["ms", "en"]] as const) {
  test(`/${locale}: the ${source} texts with no translation show with their lang and the note`, async ({ page, request }) => {
    const { about, team } = await apiPage(request, shelter);
    const t = texts[locale];
    setSource(source);
    await page.goto(`/${locale}/shelter/${shelter}`);
    const note = fill(t.Campaign.originalOnly, { language: t.Languages[source] });
    const notes = page.locator(".campaign-translation");
    await expect(notes).toHaveText(Array(team.length + 1).fill(note));
    await expectSeen(notes);
    await expect(page.locator(".shelter-about")).toHaveText(about ?? "");
    await expect(page.locator(".team-role")).toHaveText(team.map((person) => person.role));
    for (const text of await page.locator(".shelter-about, .team-role, .team-text").all())
      await expect(text).toHaveAttribute("lang", source);
    await expectNoAxe(page);
    if (locale === "ms") await pictures(page, "k2");
  });
}
