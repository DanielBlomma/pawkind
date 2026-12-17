import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

/**
 * B-15, task 2: after a simulated sponsorship, the sponsor opens the dashboard. It shows only the simulated amount and
 * the public progress of each campaign, as text, with the label "Illustrative – not verified impact".
 * The shared checks in pages.ts (axe, reflow, themes, settings) also cover /sponsors/dashboard with a sponsorship.
 */

/** Presses Tab until the target has the focus. */
async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((element) => element === document.activeElement).catch(() => false)) return;
  }
  throw new Error(`Tab did not reach ${target}`);
}

/** Confirms a simulated sponsorship from the discovery page with a choice in the URL. */
async function sponsor(page: Page, locale: "en" | "ms", campaigns: string, amount: number) {
  await page.goto(`/${locale}/sponsors?campaigns=${campaigns}&amount=${amount}`);
  await page.getByRole("main").getByRole("button").last().click();
  await expect(page).toHaveURL(/\/sponsors\/review\?/);
  await page.getByRole("main").getByRole("button").last().click();
  await expect(page).toHaveURL(/\/sponsors\/confirmation\?ref=SIM-/);
}

/** The text of each card of the dashboard. formatMoney gives a no-break space. */
const cards = (page: Page) =>
  page.locator(".sponsor-list > li").evaluateAll((items) => items.map((item) => (item.innerText ?? "").replace(/\u00a0/g, " ").split("\n").filter(Boolean)));

const scrollWidth = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

const smallTargets = (page: Page) =>
  page
    .getByRole("main")
    .locator("a, button")
    .evaluateAll((elements) =>
      elements.filter((element) => {
        const rect = element.getBoundingClientRect();
        return rect.width < 44 || rect.height < 44;
      }).map((element) => element.textContent),
    );

test("at 320 CSS px the sponsor opens the dashboard with the keyboard and reads the amount and the progress as text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await sponsor(page, "en", "milo-vaccines,lucky-rescue", 500);
  await tabTo(page, page.getByRole("link", { name: "Open your sponsor dashboard" }));
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL("/en/sponsors/dashboard");
  await expect(page).toHaveTitle("Sponsor dashboard – PawKind demo");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your sponsor dashboard");
  await expect(page.locator(".donate-notice")).toContainText("Simulated");
  await expect(page.getByText("Illustrative – not verified impact")).toBeVisible();
  await expect(page.getByRole("list").filter({ has: page.locator("h2") })).toHaveAccessibleDescription("Illustrative – not verified impact");
  const expected = [
    ["Vaccines for Milo", "Paws Haven KL", "Your simulated amount", "RM 250", "Public progress of the campaign", "RM 120 raised of RM 500 (24%)"],
    ["A safe place for Lucky", "Johor Furry Friends", "Your simulated amount", "RM 250", "Public progress of the campaign", "RM 300 raised of RM 1,200 (25%)"],
  ];
  expect(await cards(page)).toEqual(expected);
  expect(await scrollWidth(page)).toBe(0);
  expect(await smallTargets(page)).toEqual([]);

  // A reload in the same tab keeps the dashboard.
  await page.reload();
  expect(await cards(page)).toEqual(expected);
  await tabTo(page, page.getByRole("link", { name: "Sponsor more campaigns" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/en/sponsors");
});

test("in ms, two sponsorships add up for each campaign, and the public progress does not change", async ({ page }) => {
  await page.goto("/ms/campaigns/milo-vaccines");
  const progress = await page.locator(".campaign-progress-text").first().textContent();
  await sponsor(page, "ms", "milo-vaccines,lucky-rescue", 500);
  await sponsor(page, "ms", "milo-vaccines,oyen-sterilisation,lucky-rescue", 100);
  await page.getByRole("link", { name: "Buka papan pemuka penaja anda" }).click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Papan pemuka penaja anda");
  await expect(page.getByText("Ilustrasi – bukan impak yang disahkan")).toBeVisible();
  const shown = await cards(page);
  expect(shown.map((card) => [card[0], card[3]])).toEqual([
    ["Vaksin untuk Milo", "RM 283.34"],
    ["Tempat selamat untuk Lucky", "RM 283.33"],
    ["Pemandulan untuk Oyen", "RM 33.33"],
  ]);
  expect(shown[0][5]).toBe(progress?.replace(/\u00a0/g, " "));

  await page.goto("/ms/campaigns/milo-vaccines");
  await expect(page.locator(".campaign-progress-text").first()).toHaveText(progress!);
});

test("without a sponsorship in the tab, the dashboard says so and links to the discovery page", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/en/sponsors/dashboard");
  await expect(page.getByText("This browser tab has no simulated sponsorship.", { exact: false })).toBeVisible();
  await expect(page.locator(".sponsor-list")).toHaveCount(0);
  expect(await scrollWidth(page)).toBe(0);
  expect(await smallTargets(page)).toEqual([]);
  await page.getByRole("link", { name: "Find campaigns to sponsor" }).click();
  await expect(page).toHaveURL("/en/sponsors");
});

for (const locale of ["en", "ms"] as const) {
  test(`/${locale}/sponsors/dashboard without a sponsorship has no critical or serious axe issue in each theme`, async ({ page }) => {
    await page.goto(`/${locale}/sponsors/dashboard`);
    await expect(page.getByRole("main").getByRole("link")).toBeVisible();
    const select = page.getByRole("banner").getByRole("combobox");
    const themes = await select.locator("option").evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value));
    expect(themes.length).toBeGreaterThan(1);
    for (const theme of themes) {
      await select.selectOption(theme);
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      const issues = results.violations.filter((violation) => violation.impact === "critical" || violation.impact === "serious");
      expect(issues.map((violation) => violation.id), `theme ${theme}`).toEqual([]);
    }
  });
}
