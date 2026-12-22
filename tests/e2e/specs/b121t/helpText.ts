import { expect, type Page } from "@playwright/test";

/** Fixed words, not read from the message files: the heading, the true first sentence and the old wrong place. */
export const words = {
  en: {
    title: "Accessibility settings",
    first: "The Settings link is at the bottom of each page, in the footer.",
    old: ["in the menu", "Open Settings"],
    link: "Settings",
  },
  ms: {
    title: "Tetapan kebolehcapaian",
    first: "Pautan Tetapan ada di bahagian bawah setiap halaman, dalam kaki halaman.",
    old: ["dalam menu", "Buka Tetapan"],
    link: "Tetapan",
  },
};

/** B-121: the paragraph under "Accessibility settings" gives the true place, in the language of the page only. */
export async function checkHelp(page: Page, locale: "en" | "ms") {
  const other = locale === "en" ? "ms" : "en";
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
  const heading = page.getByRole("main").getByRole("heading", { level: 2, name: words[locale].title, exact: true });
  const paragraph = heading.locator("xpath=following-sibling::*[1]");
  await expect(paragraph).toBeVisible();
  const text = await paragraph.innerText();
  expect(text.split(/(?<=\.) /)[0]).toBe(words[locale].first);
  for (const old of [...words.en.old, ...words.ms.old, words[other].first]) expect(text).not.toContain(old);
}
