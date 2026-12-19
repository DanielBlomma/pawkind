import type { Page } from "@playwright/test";

export const labels = ["High contrast", "Larger text", "Simplified view", "Reduced motion"] as const;

/** What a user sees of each setting: the page colour, the text size, the menu direction and the motion state. */
export function look(page: Page) {
  return page.evaluate(() => {
    const menu = document.querySelector(".shell-nav .shell-list");
    return {
      background: getComputedStyle(document.body).backgroundColor,
      fontSize: getComputedStyle(document.documentElement).fontSize,
      menu: menu ? getComputedStyle(menu).flexDirection : null,
      motion: document.documentElement.dataset.motion ?? null,
    };
  });
}

export const standardLook = { background: "rgb(247, 241, 227)", fontSize: "16px", menu: "row", motion: null };
export const allOnLook = { background: "rgb(255, 255, 255)", fontSize: "20px", menu: "column", motion: "reduce" };
