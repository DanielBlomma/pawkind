import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";

import { setTheme, themes } from "../themes";

/** The default axe scan in each theme: no critical or serious issue. shown must be visible. Ends in the default theme. */
export async function axeAll(page: Page, state: string, shown?: Locator) {
  for (const theme of themes) {
    await setTheme(page, theme);
    if (shown) await expect(shown).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    const serious = violations.filter(({ impact }) => impact === "critical" || impact === "serious");
    const found = serious.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target.join(" ")) }));
    expect(found, `${state}, theme ${theme}`).toEqual([]);
  }
  await setTheme(page, themes[0]);
}

/** Tab from the top of the page: true for each control of main that gets the focus. */
export async function tabReaches(page: Page) {
  const controls = page.locator("main :is(a, button, textarea, input, select)");
  await controls.evaluateAll((all) => all.forEach((control, i) => control.setAttribute("data-k", String(i))));
  const count = await controls.count();
  const reached = new Set<string>();
  await page.locator("body").focus();
  for (let i = 0; i < count + 40; i++) {
    await page.keyboard.press("Tab");
    reached.add(await page.evaluate(() => document.activeElement?.getAttribute("data-k") ?? ""));
  }
  return Array.from({ length: count }, (_, i) => reached.has(String(i)));
}

/** Press Tab until the control has the focus (at most 60 times). */
export async function tabTo(page: Page, name: string) {
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    const label = await page.evaluate(() => document.activeElement?.textContent?.trim() ?? "");
    if (label === name) return;
  }
  throw new Error(`Tab does not reach ${name}`);
}
