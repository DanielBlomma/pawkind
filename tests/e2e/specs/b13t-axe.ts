import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** axe in each theme of the theme menu: no critical or serious issue. */
export async function axeEachTheme(page: Page) {
  const select = page.getByRole("banner").getByRole("combobox");
  const themes = await select.locator("option").evaluateAll((o) => o.map((x) => (x as HTMLOptionElement).value));
  expect(themes.length).toBeGreaterThan(1);
  for (const theme of themes) {
    await select.selectOption(theme);
    await expect(page.getByRole("main").getByRole("button").first()).toBeVisible();
    const found = (await new AxeBuilder({ page }).analyze()).violations;
    expect(found.filter((v) => v.impact === "critical" || v.impact === "serious"), theme).toEqual([]);
  }
}
