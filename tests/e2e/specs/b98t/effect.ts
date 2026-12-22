import { expect, type Page } from "@playwright/test";

/**
 * In the browser: the font size of each visible label of the header and footer links (the parent of each text, for
 * example .shell-brand-name and .shell-donate-pill), and the boxes of the four page links and of the nav.
 */
function shellLook() {
  const box = (element: Element) => element.getBoundingClientRect().toJSON() as DOMRect;
  const sizes: number[] = [];
  for (const link of document.querySelectorAll("header a, footer a")) {
    const texts = document.createTreeWalker(link, NodeFilter.SHOW_TEXT);
    for (let text = texts.nextNode(); text; text = texts.nextNode()) {
      if (text.textContent!.trim()) sizes.push(parseFloat(getComputedStyle(text.parentElement!).fontSize));
    }
  }
  return {
    sizes,
    rows: [...document.querySelectorAll(".shell-list > li > a:not(.shell-donate)")].map(box),
    nav: box(document.querySelector(".shell-nav")!),
  };
}

export const shell = (page: Page) => page.evaluate(shellLook);

/** Larger text makes each shell label 1.25 times bigger. Simplified view puts each page link on a full row. */
export async function expectEffect(page: Page, standard: number[]) {
  const { sizes, rows, nav } = await shell(page);
  expect(sizes.length).toBeGreaterThanOrEqual(11);
  expect(sizes).toEqual(standard.map((size) => size * 1.25));
  expect(rows).toHaveLength(4);
  rows.forEach((row, index) => {
    expect(row.width, `row ${index}`).toBeCloseTo(nav.width, 0);
    if (index > 0) expect(row.top, `row ${index}`).toBeGreaterThanOrEqual(rows[index - 1].bottom);
  });
}
