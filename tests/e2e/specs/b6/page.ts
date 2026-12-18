import type { Page } from "@playwright/test";

export async function shot(page: Page, name: string, fullPage = true) {
  if (process.env.PROOF_DIR) await page.screenshot({ path: `${process.env.PROOF_DIR}/${name}.png`, fullPage });
}

/** What a user sees of each setting: the page colour, the text size, the menu direction and the motion state. */
export function look(page: Page) {
  return page.evaluate(() => {
    const menu = document.querySelector("header > nav ul");
    return {
      background: getComputedStyle(document.body).backgroundColor,
      fontSize: getComputedStyle(document.documentElement).fontSize,
      menu: menu ? getComputedStyle(menu).flexDirection : null,
      motion: document.documentElement.dataset.motion ?? null,
    };
  });
}

export function attributes(page: Page) {
  return page.evaluate(() => ({ ...document.documentElement.dataset }));
}
