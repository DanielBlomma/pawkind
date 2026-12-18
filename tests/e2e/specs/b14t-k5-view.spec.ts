import { test, type Page } from "@playwright/test";

import { card, published } from "./b14";
import { locales, main, milo, publish, texts, updateWith, type Loc } from "./b14t";
import { edgePhoto } from "./b14t-photo";
import { expectFullPhoto, expectTargets } from "./b14t-view";

// B-14 K5 (#2249): the photo shows in full, the controls are 44×44 CSS px, and a long word does not scroll at 320 CSS px.
const word = "x".repeat(1000);

async function check(page: Page, locale: Loc, width: number) {
  const t = texts[locale];
  const button = (name: string) => main(page).getByRole("button", { name });
  await page.setViewportSize({ width, height: 800 });
  await page.goto(`/${locale}/shelters/demo`);
  await expectTargets(published.map((c) => card(page, c.name[locale]).getByRole("link", { name: t.Shelter.writeUpdate })));
  await page.goto(`/${locale}${milo.update}`);
  await expectTargets([button(t.Update.preview), main(page).getByRole("link", { name: t.Update.cancel })]);
  await main(page).getByLabel(t.Update.textLabel).fill(word);
  await main(page).getByLabel(t.Update.photoLabel).setInputFiles(await edgePhoto(page));
  await button(t.Update.preview).click();
  await expectTargets([button(t.Update.publish), button(t.Update.change)]);
  await expectFullPhoto(page, updateWith(page, word).getByRole("img"), width);
  await publish(page, locale);
  await expectFullPhoto(page, updateWith(page, word).getByRole("img"), width);
}

for (const locale of locales) {
  for (const width of [320, 390]) {
    test(`${locale}: at ${width} CSS px the photo is complete, the controls are 44 px, and nothing scrolls`, async ({ page }) => {
      await check(page, locale, width);
    });
  }
}
