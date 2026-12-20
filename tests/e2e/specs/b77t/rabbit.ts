import { expect, type Page } from "@playwright/test";

/** B-77: "arnab" is the Malay word for rabbit (#2742). */
export const rabbit = /rabbit|arnab/i;

/** The open published campaigns of the demo seed, before and after B-77. */
export const openIds = ["milo-vaccines", "bella-leg-surgery", "coco-food", "lucky-rescue", "oyen-sterilisation", "putih-food", "rimau-eye-treatment", "max-sterilisation"];

/** The text that a user sees or hears: the visible text, each image source and alt, and each label and title. */
export async function seenText(page: Page) {
  return page.evaluate(() => {
    const parts = [document.title, document.body.innerText];
    for (const element of document.querySelectorAll("img, [aria-label], [title], svg title, source, use")) {
      for (const name of ["src", "srcset", "alt", "aria-label", "title", "href"]) parts.push(element.getAttribute(name) ?? "");
      parts.push(element.tagName === "title" ? (element.textContent ?? "") : "");
    }
    return parts.join("\n");
  });
}

/** The page has no rabbit in the text, the images and the labels. */
export async function expectNoRabbit(page: Page) {
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const text = await seenText(page);
  expect(text.match(rabbit), page.url()).toBeNull();
}
