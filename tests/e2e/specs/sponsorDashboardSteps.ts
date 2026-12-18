import { expect, type Locator, type Page } from "@playwright/test";

/** Presses Tab until the target has the focus. */
export async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((element) => element === document.activeElement).catch(() => false)) return;
  }
  throw new Error(`Tab did not reach ${target}`);
}

/** Confirms a simulated sponsorship from the discovery page with a choice in the URL. */
export async function sponsor(page: Page, locale: "en" | "ms", campaigns: string, amount: number) {
  await page.goto(`/${locale}/sponsors?campaigns=${campaigns}&amount=${amount}`);
  await page.getByRole("main").getByRole("button").last().click();
  await expect(page).toHaveURL(/\/sponsors\/review\?/);
  await page.getByRole("main").getByRole("button").last().click();
  await expect(page).toHaveURL(/\/sponsors\/confirmation\?ref=[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
}

/** The lines of each card of the dashboard. formatMoney gives a no-break space. */
export const cards = (page: Page) =>
  page
    .locator(".sponsor-list > li")
    .evaluateAll((items) => items.map((item) => (item as HTMLElement).innerText.replace(/\u00a0/g, " ").split("\n").filter(Boolean)));

/** The width of the horizontal scroll, 0 when the page does not scroll to the side. */
export const scrollWidth = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** The text of each link and button in main that is smaller than 44×44 CSS px. */
export const smallTargets = (page: Page) =>
  page
    .getByRole("main")
    .locator("a, button")
    .evaluateAll((elements) =>
      elements
        .filter((element) => {
          const rect = element.getBoundingClientRect();
          return rect.width < 44 || rect.height < 44;
        })
        .map((element) => element.textContent),
    );
