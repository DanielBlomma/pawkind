import AxeBuilder from "@axe-core/playwright";
import { expect, test as base, type Locator, type Page } from "@playwright/test";

/**
 * B-15, task 1: a company sponsor filters the sponsor opportunities by type of help, selects one campaign or a portfolio,
 * enters one amount and confirms a simulated sponsorship. The amount splits in equal parts, and the sum is the amount.
 */

// The test fails on a page error, a console error or a dialog.
const test = base.extend<{ errors: void }>({
  errors: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(`${message.text()} ${message.location().url}`);
    });
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("dialog", (dialog) => {
      errors.push(`dialog: ${dialog.message()}`);
      void dialog.dismiss();
    });
    await use();
    expect(errors).toEqual([]);
  }, { auto: true }],
});

/** Presses Tab until the target has the focus. Only the keyboard moves the focus. */
async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((element) => element === document.activeElement).catch(() => false)) return;
  }
  throw new Error(`Tab did not reach ${target}`);
}

/** The rows of the summary lists as [term, value] pairs. formatMoney gives a no-break space. */
async function rows(page: Page) {
  return page.locator(".donate-summary > div").evaluateAll((divs) =>
    divs.map((div) => [...div.children].map((cell) => (cell.textContent ?? "").replace(/ /g, " "))),
  );
}

const notice = (page: Page) => page.locator(".donate-notice");

test("at 320 CSS px a sponsor filters by Medical care, selects one campaign, and confirms a simulated sponsorship with only the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/en");
  await tabTo(page, page.getByRole("navigation").getByRole("link", { name: "For sponsors" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/en/sponsors");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sponsor animal campaigns");
  await expect(notice(page)).toContainText("Simulated");

  const count = page.getByRole("status").filter({ hasText: /campaigns? found/ });
  await expect(count).toHaveText("7 campaigns found");
  const filter = page.getByRole("combobox", { name: "Type of help" });
  await tabTo(page, filter);
  await page.keyboard.type("Medical");
  await expect(filter).toHaveValue("medical");
  await expect(count).toHaveText("3 campaigns found");
  const cards = page.locator(".sponsor-list > li");
  await expect(cards).toHaveCount(3);
  for (const card of await cards.all()) await expect(card).toContainText("Why it shows: Medical care");

  const bella = page.getByRole("checkbox", { name: "Leg surgery for Bella" });
  await tabTo(page, bella);
  await page.keyboard.press("Space");
  await expect(bella).toBeChecked();
  await expect(page.getByText("1 campaign selected")).toBeVisible();
  await tabTo(page, page.getByRole("textbox", { name: "Amount in RM" }));
  await page.keyboard.type("500");
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL("/en/sponsors/review?campaigns=bella-leg-surgery&amount=500");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Check your sponsorship");
  await expect(notice(page)).toContainText("Simulated");
  expect(await rows(page)).toEqual([
    ["Leg surgery for Bella – Selangor Stray Care", "RM 500"],
    ["Total", "RM 500"],
  ]);
  await tabTo(page, page.getByRole("button", { name: "Confirm simulated sponsorship" }));
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\/en\/sponsors\/confirmation\?ref=SIM-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Thank you for your sponsorship");
  await expect(notice(page)).toContainText("Simulated");
  const confirmed = await rows(page);
  expect(confirmed.slice(2)).toEqual([
    ["Payment", "Simulated"],
    ["Leg surgery for Bella – Selangor Stray Care", "RM 500"],
    ["Total", "RM 500"],
  ]);
  const scroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(scroll).toBe(0);
});

test("a portfolio of three campaigns splits RM 100 in equal parts with the sum RM 100, and Back keeps the choice", async ({ page }) => {
  await page.goto("/en/sponsors");
  for (const name of ["Vaccines for Milo", "Leg surgery for Bella", "A safe place for Lucky"]) {
    await page.getByRole("checkbox", { name }).check();
  }
  await expect(page.getByText("3 campaigns selected")).toBeVisible();
  await page.getByRole("textbox", { name: "Amount in RM" }).fill("100");
  await page.getByRole("button", { name: "Continue to check" }).click();

  await expect(page).toHaveURL("/en/sponsors/review?campaigns=milo-vaccines,bella-leg-surgery,lucky-rescue&amount=100");
  const parts = [
    ["Vaccines for Milo – Paws Haven KL", "RM 33.34"],
    ["Leg surgery for Bella – Selangor Stray Care", "RM 33.33"],
    ["A safe place for Lucky – Johor Furry Friends", "RM 33.33"],
    ["Total", "RM 100"],
  ];
  expect(await rows(page)).toEqual(parts);

  await page.getByRole("link", { name: "Change the sponsorship" }).click();
  await expect(page).toHaveURL("/en/sponsors?campaigns=milo-vaccines,bella-leg-surgery,lucky-rescue&amount=100");
  await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(3);
  await expect(page.getByRole("textbox", { name: "Amount in RM" })).toHaveValue("100");
  await page.getByRole("button", { name: "Continue to check" }).click();
  await page.getByRole("button", { name: "Confirm simulated sponsorship" }).click();

  await expect(page).toHaveURL(/\/en\/sponsors\/confirmation\?ref=/);
  expect((await rows(page)).slice(3)).toEqual(parts);
  // A reload in the same tab keeps the confirmation.
  await page.reload();
  expect((await rows(page)).slice(3)).toEqual(parts);
  // The review page is not in the history any more, so Back goes to the discovery page with the choice.
  await page.goBack();
  await expect(page).toHaveURL("/en/sponsors?campaigns=milo-vaccines,bella-leg-surgery,lucky-rescue&amount=100");
  await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(3);
});

test("in ms, the errors show, the confirmation says Simulasi, and the public progress does not change", async ({ page }) => {
  await page.goto("/ms/campaigns/milo-vaccines");
  const progress = await page.locator(".campaign-progress-text").first().textContent();

  await page.goto("/ms/sponsors");
  await page.getByRole("textbox", { name: "Jumlah dalam RM" }).fill("50");
  await page.getByRole("button", { name: "Teruskan untuk semak" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Pilih satu kempen atau lebih");
  await expect(page.getByRole("checkbox").first()).toBeFocused();

  await page.getByRole("checkbox", { name: "Vaksin untuk Milo" }).check();
  await page.getByRole("button", { name: "Teruskan untuk semak" }).click();
  await expect(page.getByText("Jumlah terlalu kecil. Masukkan jumlah dari RM 100 hingga RM 50,000")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Jumlah dalam RM" })).toBeFocused();

  await page.getByRole("textbox", { name: "Jumlah dalam RM" }).fill("50,000");
  await page.getByRole("button", { name: "Teruskan untuk semak" }).click();
  await page.getByRole("button", { name: "Sahkan tajaan simulasi" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Terima kasih atas tajaan anda");
  await expect(notice(page)).toContainText("Simulasi");
  expect((await rows(page)).slice(2)).toEqual([
    ["Pembayaran", "Simulasi"],
    ["Vaksin untuk Milo – Paws Haven KL", "RM 50,000"],
    ["Jumlah keseluruhan", "RM 50,000"],
  ]);

  await page.goto("/ms/campaigns/milo-vaccines");
  await expect(page.locator(".campaign-progress-text").first()).toHaveText(progress!);
});

test("an invalid review URL goes back to the discovery page", async ({ page }) => {
  for (const query of ["?campaigns=coco-food&amount=500", "?campaigns=milo-vaccines&amount=99", "?amount=500", ""]) {
    await page.goto(`/en/sponsors/review${query}`);
    await expect(page).toHaveURL("/en/sponsors");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sponsor animal campaigns");
  }
});

test("at 320 CSS px each checkbox label, link and button of the sponsor pages is 44x44 CSS px or more", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/en/sponsors?campaigns=milo-vaccines,lucky-rescue&amount=500");
  const small = async () =>
    page
      .getByRole("main")
      .locator("label.pk-choice, a, button")
      .evaluateAll((elements) =>
        elements
          .map((element) => ({ text: element.textContent?.trim(), rect: element.getBoundingClientRect() }))
          .filter(({ rect }) => rect.width < 44 || rect.height < 44)
          .map(({ text }) => text),
      );
  expect(await small()).toEqual([]);
  await page.getByRole("button", { name: "Continue to check" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Check your sponsorship");
  expect(await small()).toEqual([]);
  await page.getByRole("button", { name: "Confirm simulated sponsorship" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Thank you for your sponsorship");
  expect(await small()).toEqual([]);
});

for (const locale of ["en", "ms"] as const) {
  test(`/${locale}/sponsors with the campaign error and the amount error has no critical or serious axe issue in each theme`, async ({ page }) => {
    await page.goto(`/${locale}/sponsors?amount=abc`);
    await page.getByRole("main").getByRole("button").last().click();
    await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
    await expect(page.getByRole("textbox")).toHaveAttribute("aria-invalid", "true");
    const select = page.getByRole("banner").getByRole("combobox");
    const themes = await select.locator("option").evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value));
    expect(themes.length).toBeGreaterThan(1);
    for (const theme of themes) {
      await select.selectOption(theme);
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      const issues = results.violations
        .filter((violation) => violation.impact === "critical" || violation.impact === "serious")
        .map((violation) => ({ id: violation.id, targets: violation.nodes.map((node) => node.target.join(" ")) }));
      expect(issues, `theme ${theme}`).toEqual([]);
    }
  });
}
