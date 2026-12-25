import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { card, copyNotes, fill, locales, openKit, postParts, posts, texts } from "./kit";

// K1 and K3: one post for each network in each language, the shelter language (en) first; one push copies a post.
for (const locale of locales) {
  test(`/${locale}: each Copy button copies its full post, and the live region says it`, async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await openKit(page, locale);
    const t = texts[locale].ShareKit;
    const parts = await postParts(posts(page));
    const names = ["Facebook", "Instagram", "TikTok"];
    expect(parts.map(({ network, lang }) => `${network} ${lang}`)).toEqual([...names.map((n) => `${n} en`), ...names.map((n) => `${n} ms`)]);
    await expect(card(page).getByRole("heading", { level: 4 })).toHaveText([t.images, t.language.en, t.language.ms]);
    await expect(card(page).locator(".share-kit-post > [role=status].share-kit-note")).toHaveCount(6);
    await expect(copyNotes(page)).toHaveText(Array(6).fill(""));
    for (const [index, part] of parts.entries()) {
      const button = posts(page).nth(index).getByRole("button", { name: fill(t.copy, { network: part.network }) });
      await button.focus();
      await page.keyboard.press("Enter");
      const language = t.languageName[part.lang as "en" | "ms"];
      const said = fill(t.copied, { network: part.network, language });
      await expect(copyNotes(page)).toHaveText(Array.from({ length: 6 }, (_, at) => (at === index ? said : "")));
      await expect(copyNotes(page).nth(index)).toBeInViewport();
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(part.text);
    }
  });
}
