import { expect, type Page } from "@playwright/test";

/** The font size of each header and footer link, and the boxes of the four page links and of the nav. */
export const shell = (page: Page) =>
  page.evaluate(() => {
    const box = (element: Element) => element.getBoundingClientRect().toJSON() as DOMRect;
    const links = [...document.querySelectorAll(".shell-list > li > a:not(.shell-donate)")];
    return {
      sizes: [...document.querySelectorAll("header a, footer a")].map((link) => parseFloat(getComputedStyle(link).fontSize)),
      rows: links.map(box),
      nav: box(document.querySelector(".shell-nav")!),
    };
  });

/** Larger text makes each shell link 1.25 times bigger. Simplified view puts each page link on a full row. */
export async function expectEffect(page: Page, standard: number[]) {
  const { sizes, rows, nav } = await shell(page);
  expect(sizes).toEqual(standard.map((size) => size * 1.25));
  expect(rows).toHaveLength(4);
  rows.forEach((row, index) => {
    expect(row.width, `row ${index}`).toBeCloseTo(nav.width, 0);
    if (index > 0) expect(row.top, `row ${index}`).toBeGreaterThanOrEqual(rows[index - 1].bottom);
  });
}
