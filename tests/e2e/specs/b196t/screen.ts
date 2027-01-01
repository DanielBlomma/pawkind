import { expect, type Page } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";
import { stepText, type Loc } from "../b12t";
import { editor } from "../b180/editor";
import { parts, shownFacts } from "./words";

/** The user sees each fact of the campaign next to the three texts. */
export async function expectFacts(page: Page, facts: string[]) {
  const values = page.getByRole("main").locator(".draft-sources dd");
  await expect(values).toHaveText(facts);
  for (const value of await values.all()) await expectSeen(value);
}

/** What step 3 or the draft page shows of the campaign: the photo, the facts and the text. */
export async function shown(page: Page, locale: Loc) {
  const { field, preview, main } = editor(page, locale);
  const image = preview.getByRole("img");
  await expect(image).toHaveJSProperty("complete", true);
  expect(await image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expectSeen(image);
  const text: string[] = [];
  for (const part of parts) text.push(await field(part).inputValue());
  await expectFacts(page, shownFacts[locale]);
  const facts = await main.locator(".draft-sources dl > div").allInnerTexts();
  return { photo: await image.getAttribute("src"), alt: await image.getAttribute("alt"), facts, text };
}

/** The page shows step 3, and the user sees the story in its field and in the preview. */
export async function expectStep3(page: Page, locale: Loc, story: string) {
  const { main, field, preview } = editor(page, locale);
  await expect(main.getByRole("heading", { level: 1 })).toContainText(stepText(locale, 3));
  await expect(field("story")).toHaveValue(story);
  await expectSeen(field("story"));
  await expectSeen(preview.getByText(story, { exact: true }));
}
