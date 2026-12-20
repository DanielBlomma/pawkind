import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { setTheme, themes } from "./themes";

/** axe in each theme of the theme menu: no critical or serious issue. */
export async function axeEachTheme(page: Page) {
  for (const theme of themes) {
    await setTheme(page, theme);
    await expect(page.getByRole("main").getByRole("button").first()).toBeVisible();
    const found = (await new AxeBuilder({ page }).analyze()).violations;
    expect(found.filter((v) => v.impact === "critical" || v.impact === "serious"), theme).toEqual([]);
  }
}
