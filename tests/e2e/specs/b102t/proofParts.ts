import type { Page } from "@playwright/test";

/** A 1 px magenta line across the page at y (CSS px from the top of the page). It replaces the last line. */
export const line = (page: Page, y: number) =>
  page.evaluate((top) => {
    document.getElementById("proof-line")?.remove();
    const mark = document.body.appendChild(document.createElement("div"));
    mark.id = "proof-line";
    mark.style.cssText = `position:absolute;left:0;right:0;top:${top}px;height:1px;background:#d0008f;z-index:99`;
  }, y);

/** In the browser: the vertical middle of the EN text box of the header. */
export function enMiddle() {
  const range = document.createRange();
  range.selectNodeContents(document.querySelector("header .shell-language a")!.firstChild!);
  const { top, height } = range.getBoundingClientRect();
  return top + height / 2;
}

/** One picture of the header only, when BEVIS_DIR is set. */
export async function header(page: Page, name: string) {
  if (process.env.BEVIS_DIR) await page.getByRole("banner").screenshot({ path: `${process.env.BEVIS_DIR}/${name}.png` });
}

/** One picture of the window only, when BEVIS_DIR is set. */
export async function view(page: Page, name: string) {
  if (process.env.BEVIS_DIR) await page.screenshot({ path: `${process.env.BEVIS_DIR}/${name}.png` });
}

/** The scroll position of the window. */
export const scrollY = (page: Page) => page.evaluate(() => window.scrollY);
