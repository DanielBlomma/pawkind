import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { card, copyNote, fill, locales, openKit, postParts, posts, texts } from "./kit";

// K1 and K3: one post for each network in each language, the shelter language (en) first; one push copies a post.
for (const locale of locales) {
  test(`/${locale}: each Copy button copies its full post, and the live region says it`, async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await openKit(page, locale);
    const t = texts[locale].ShareKit;
    const parts = await postParts(posts(page));
    const names = ["Facebook", "Instagram", "TikTok"];
    expect(parts.map(({ network, lang }) => `${network} ${lang}`)).toEqual([...names.map((n) => `${n} en`), ...names.map((n) => `${n} ms`)]);
    await expect(card(page).getByRole("heading", { level: 4 })).toHaveText([t.language.en, t.language.ms]);
    await expect(copyNote(page)).toHaveAttribute("role", "status");
    await expect(copyNote(page)).toHaveText("");
    for (const [index, part] of parts.entries()) {
      const button = posts(page).nth(index).getByRole("button", { name: fill(t.copy, { network: part.network }) });
      await button.focus();
      await page.keyboard.press("Enter");
      const language = t.languageName[part.lang as "en" | "ms"];
      await expect(copyNote(page)).toHaveText(fill(t.copied, { network: part.network, language }));
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(part.text);
    }
  });
}
