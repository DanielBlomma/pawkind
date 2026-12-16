import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

// The no-break space of formatMoney ("RM 50").
const rm = (amount: string) => `RM ${amount}`;

/** The flow asks for no account and no card: no password, e-mail or card field, and no checkbox (no recurring option). */
async function expectNoAccountOrCardField(page: Page) {
  await expect(page.locator('input[type="password"], input[type="email"], [autocomplete^="cc-"], input[type="checkbox"]')).toHaveCount(0);
}

test("a donor selects a preset amount, checks it, and changes it without loss of data", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines");
  await page.getByRole("link", { name: "Donate to Milo" }).click();
  await expect(page).toHaveURL("/en/campaigns/milo-vaccines/donate");
  await expect(page).toHaveTitle("Donate to Milo – PawKind demo");
  await expect(page.getByRole("status")).toContainText("Simulated payment – no real money moves");
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
  await expectNoAccountOrCardField(page);

  await page.getByRole("radio", { name: rm("50") }).check();
  await page.getByRole("button", { name: "Continue to check" }).click();

  await expect(page).toHaveURL("/en/campaigns/milo-vaccines/donate/review?amount=50");
  await expect(page).toHaveTitle("Check your donation – PawKind demo");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Check your donation");
  await expect(page.getByRole("status")).toContainText("Simulated payment – no real money moves");
  await expect(page.locator(".donate-summary")).toContainText(rm("50"));
  await expect(page.locator(".donate-summary")).toContainText("Vaccines for Milo");
  await expect(page.locator(".donate-summary")).toContainText("Paws Haven KL");
  await expectNoAccountOrCardField(page);

  await page.getByRole("link", { name: "Change the amount" }).click();
  await expect(page).toHaveURL("/en/campaigns/milo-vaccines/donate?amount=50");
  await expect(page.getByRole("radio", { name: rm("50") })).toBeChecked();

  await page.getByRole("radio", { name: rm("100") }).check();
  await page.getByRole("button", { name: "Continue to check" }).click();
  await expect(page.locator(".donate-summary")).toContainText(rm("100"));
});

test("the browser Back button from the review page keeps another amount", async ({ page }) => {
  await page.goto("/en/campaigns/bella-leg-surgery/donate");
  await page.getByRole("radio", { name: "Another amount" }).check();
  await page.getByRole("textbox", { name: "Amount in RM" }).fill("25.50");
  await page.getByRole("button", { name: "Continue to check" }).click();
  await expect(page).toHaveURL("/en/campaigns/bella-leg-surgery/donate/review?amount=25.5");
  await expect(page.locator(".donate-summary")).toContainText(rm("25.50"));
  await expect(page.locator(".donate-summary")).toContainText("Leg surgery for Bella");
  await expect(page.locator(".donate-summary")).toContainText("Selangor Stray Care");

  await page.goBack();
  await expect(page).toHaveURL("/en/campaigns/bella-leg-surgery/donate?amount=25.5");
  await expect(page.getByRole("radio", { name: "Another amount" })).toBeChecked();
  await expect(page.getByRole("textbox", { name: "Amount in RM" })).toHaveValue("25.5");

  await page.getByRole("link", { name: "Back to the campaign" }).click();
  await expect(page).toHaveURL("/en/campaigns/bella-leg-surgery");
});

test("the Back link of the review page keeps the amount", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
  await page.getByRole("link", { name: "Back to the amount" }).click();
  await expect(page.getByRole("radio", { name: rm("20") })).toBeChecked();
});

for (const { input, message } of [
  { input: "", message: "Enter the amount in RM" },
  { input: "abc", message: "Enter the amount as a number, for example 25 or 25.50" },
  { input: "4.99", message: `The amount is too small. Enter an amount from ${rm("5")} to ${rm("10,000")}` },
  { input: "10000.01", message: `The amount is too large. Enter an amount from ${rm("5")} to ${rm("10,000")}` },
]) {
  test(`another amount "${input}" shows an alert, and the focus goes to the field`, async ({ page }) => {
    await page.goto("/en/campaigns/milo-vaccines/donate");
    await page.getByRole("radio", { name: "Another amount" }).check();
    const field = page.getByRole("textbox", { name: "Amount in RM" });
    await field.fill(input);
    await page.getByRole("button", { name: "Continue to check" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(message);
    await expect(field).toBeFocused();
    await expect(field).toHaveAttribute("aria-invalid", "true");
    await expect(field).toHaveAccessibleDescription(new RegExp(message.replace(/[.()]/g, "\\$&")));
    await expect(page).toHaveURL("/en/campaigns/milo-vaccines/donate");
  });
}

for (const amount of ["5", "10000"]) {
  test(`the limit RM ${amount} is valid and the review page shows it`, async ({ page }) => {
    await page.goto("/en/campaigns/milo-vaccines/donate");
    await page.getByRole("radio", { name: "Another amount" }).check();
    await page.getByRole("textbox", { name: "Amount in RM" }).fill(amount);
    await page.getByRole("button", { name: "Continue to check" }).click();
    await expect(page).toHaveURL(`/en/campaigns/milo-vaccines/donate/review?amount=${amount}`);
    await expect(page.locator(".donate-summary")).toContainText(rm(amount === "5" ? "5" : "10,000"));
  });
}

test("without a choice, an alert shows and the focus goes to the first amount", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines/donate");
  await page.getByRole("button", { name: "Continue to check" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Choose an amount, or choose Another amount and enter it");
  await expect(page.getByRole("radio", { name: rm("20") })).toBeFocused();
});

test("in ms, the notice, the error and the review page are in Malay", async ({ page }) => {
  await page.goto("/ms/campaigns/milo-vaccines/donate");
  await expect(page.getByRole("status")).toContainText("Pembayaran simulasi – tiada wang sebenar berpindah");
  await page.getByRole("button", { name: "Teruskan untuk semak" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Pilih jumlah, atau pilih Jumlah lain dan masukkannya");
  await page.getByRole("radio", { name: rm("20") }).check();
  await page.getByRole("button", { name: "Teruskan untuk semak" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Semak derma anda");
  await expect(page.getByRole("status")).toContainText("Pembayaran simulasi – tiada wang sebenar berpindah");
  await expect(page.locator(".donate-summary")).toContainText("Vaksin untuk Milo");
});

test("a language change on the review page keeps the amount", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=50");
  await page.getByRole("link", { name: "Bahasa Melayu" }).click();
  await expect(page).toHaveURL("/ms/campaigns/milo-vaccines/donate/review?amount=50");
  await expect(page.locator(".donate-summary")).toContainText(rm("50"));
  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL("/en/campaigns/milo-vaccines/donate/review?amount=50");
});

test("a language change on the amount step keeps the amount", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines/donate?amount=50");
  await page.getByRole("link", { name: "Bahasa Melayu" }).click();
  await expect(page).toHaveURL("/ms/campaigns/milo-vaccines/donate?amount=50");
  await expect(page.getByRole("radio", { name: rm("50") })).toBeChecked();
});

for (const query of ["", "?amount=abc", "?amount=4.99", "?amount=10000.01"]) {
  test(`the review page without a valid amount (${query || "no amount"}) opens the amount step`, async ({ page }) => {
    await page.goto(`/en/campaigns/milo-vaccines/donate/review${query}`);
    await expect(page).toHaveURL("/en/campaigns/milo-vaccines/donate");
    await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
  });
}

test("/en/campaigns/no-such-campaign/donate/review?amount=20 gives 404", async ({ page }) => {
  const response = await page.goto("/en/campaigns/no-such-campaign/donate/review?amount=20");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Campaign not found");
});

test.describe("at 320 CSS px", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("the amount choices, the field, the button and the links are 44x44 CSS px or more", async ({ page }) => {
    await page.goto("/ms/campaigns/milo-vaccines/donate");
    await page.getByRole("radio", { name: "Jumlah lain" }).check();
    const targets = page.locator("main label.pk-choice, main input.pk-input, main button, main a");
    expect(await targets.count()).toBe(7);
    for (const target of await targets.all()) {
      const box = await target.boundingBox();
      const name = await target.evaluate((element) => element.outerHTML.slice(0, 80));
      expect(box?.width, name).toBeGreaterThanOrEqual(44);
      expect(box?.height, name).toBeGreaterThanOrEqual(44);
    }
  });

  test("each link of the review page is 44x44 CSS px or more", async ({ page }) => {
    await page.goto("/ms/campaigns/milo-vaccines/donate/review?amount=20");
    const links = page.locator("main a");
    expect(await links.count()).toBe(2);
    for (const link of await links.all()) {
      const box = await link.boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(44);
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }
  });
});

// pages.ts checks the first state of each page. This checks the error state with the open amount field.
for (const locale of ["en", "ms"]) {
  test(`/${locale} amount step with an error has no critical or serious axe issue in each theme`, async ({ page }) => {
    await page.goto(`/${locale}/campaigns/milo-vaccines/donate`);
    await page.locator('input[value="other"]').check();
    await page.locator("main button[type=submit]").click();
    await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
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
