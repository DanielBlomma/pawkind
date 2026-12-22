import { expect, type Locator, type Page } from "@playwright/test";

import { seriousAxeTargets } from "../axeSteps";

const sides = ["Top", "Right", "Bottom", "Left"] as const;

/** "Edit draft" looks like a button: a visible solid border on all four sides, and 44×44 CSS px or more. */
export async function expectButtonLook(link: Locator) {
  const look = await link.evaluate((el, names) => {
    const style = getComputedStyle(el);
    const { width, height } = el.getBoundingClientRect();
    const edge = (side: string) => style.getPropertyValue(`border-${side.toLowerCase()}-width`);
    const border = names.map((side) => ({
      width: parseFloat(edge(side)),
      style: style.getPropertyValue(`border-${side.toLowerCase()}-style`),
      color: style.getPropertyValue(`border-${side.toLowerCase()}-color`),
    }));
    return { border, text: style.color, width, height };
  }, [...sides]);
  for (const edge of look.border) {
    expect(edge.style).toBe("solid");
    expect(edge.width).toBeGreaterThan(0);
    expect(edge.color).toBe(look.text);
  }
  expect(look.width).toBeGreaterThanOrEqual(44);
  expect(look.height).toBeGreaterThanOrEqual(44);
}

/** No horizontal scroll. */
export const noSideScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

/** No serious axe issue and no horizontal scroll. */
export async function checkPage(page: Page) {
  expect(await seriousAxeTargets(page)).toEqual([]);
  await noSideScroll(page);
}
