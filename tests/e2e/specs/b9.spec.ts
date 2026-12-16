import path from "node:path";

import AxeBuilder from "@axe-core/playwright";
import { expect, test as base, type Locator, type Page } from "@playwright/test";

import { campaignViews } from "../../../apps/web/lib/campaigns";
import { saveSettings, settingModes } from "./pages";

/** The acceptance tests of the donation amount step and the review page (B-9, criteria 1 to 5). */

type Locale = "en" | "ms";

// Each test fails on a page error or a console error.
const test = base.extend<{ errors: void }>({
  errors: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(`${message.text()} ${message.location().url}`);
    });
    page.on("pageerror", (error) => errors.push(error.message));
    await use();
    expect(errors).toEqual([]);
  }, { auto: true }],
});

/** The screenshots of the proof go to BEVIS_DIR, only when it is set. The picture is the viewport at the given element. */
async function proof(page: Page, name: string, at: Locator) {
  const dir = process.env.BEVIS_DIR;
  if (!dir) return;
  await at.evaluate((element) => element.scrollIntoView({ block: "start" }));
  await page.screenshot({ path: path.join(dir, `${name}.png`) });
}

const locales = ["en", "ms"] as const;
const widths = [1280, 390] as const;

// formatMoney puts a no-break space after RM.
const rm = (amount: string) => `RM ${amount}`;

/** The texts that the donor must see, as literal strings, so a run on old code fails on the page and not in a helper. */
const text = {
  en: {
    legend: "Choose an amount",
    other: "Another amount",
    field: "Amount in RM",
    hint: `From ${rm("5")} to ${rm("10,000")}, for example 25 or 25.50`,
    continue: "Continue to check",
    choose: "Choose an amount, or choose Another amount and enter it",
    required: "Enter the amount in RM",
    format: "Enter the amount as a number, for example 25 or 25.50",
    comma: "Use a full stop for cents, for example 25.50",
    min: `The amount is too small. Enter an amount from ${rm("5")} to ${rm("10,000")}`,
    max: `The amount is too large. Enter an amount from ${rm("5")} to ${rm("10,000")}`,
    reviewTitle: "Check your donation",
    terms: ["Amount", "Campaign", "Shelter"],
    change: "Change the amount",
    back: "Back to the amount",
    confirm: "Confirm simulated donation",
    receipt: "Thank you for your donation",
    noticeTitle: "Simulated payment – no real money moves",
    simulated: "Simulated",
    noticeText: "You do not need an account. This demo never asks for card details.",
  },
  ms: {
    legend: "Pilih jumlah",
    other: "Jumlah lain",
    field: "Jumlah dalam RM",
    hint: `Dari ${rm("5")} hingga ${rm("10,000")}, contohnya 25 atau 25.50`,
    continue: "Teruskan untuk semak",
    choose: "Pilih jumlah, atau pilih Jumlah lain dan masukkannya",
    required: "Masukkan jumlah dalam RM",
    format: "Masukkan jumlah sebagai nombor, contohnya 25 atau 25.50",
    min: `Jumlah terlalu kecil. Masukkan jumlah dari ${rm("5")} hingga ${rm("10,000")}`,
    max: `Jumlah terlalu besar. Masukkan jumlah dari ${rm("5")} hingga ${rm("10,000")}`,
    reviewTitle: "Semak derma anda",
    terms: ["Jumlah", "Kempen", "Pusat perlindungan"],
    change: "Tukar jumlah",
    back: "Kembali ke jumlah",
    confirm: "Sahkan derma simulasi",
    receipt: "Terima kasih atas derma anda",
    noticeTitle: "Pembayaran simulasi – tiada wang sebenar berpindah",
    simulated: "Simulasi",
    noticeText: "Anda tidak perlu akaun. Demo ini tidak pernah meminta butiran kad.",
  },
} as const;

const milo = campaignViews.find((view) => view.campaign.id === "milo-vaccines")!;
const amountStep = (locale: Locale, id = "milo-vaccines") => `/${locale}/campaigns/${id}/donate`;
const review = (locale: Locale, query: string, id = "milo-vaccines") => `/${locale}/campaigns/${id}/donate/review${query}`;

const field = (page: Page, locale: Locale) => page.getByRole("textbox", { name: text[locale].field });
const mainAlert = (page: Page) => page.getByRole("main").getByRole("alert");

/** The dd values of the review summary: the amount, the Change link, the campaign and the shelter. */
async function expectSummary(page: Page, locale: Locale, amount: string, view = milo) {
  const summary = page.getByRole("main").locator("dl");
  await expect(summary.getByRole("term")).toHaveText([...text[locale].terms]);
  await expect(summary.getByRole("definition")).toHaveText([rm(amount), text[locale].change, view.campaign.name[locale], view.shelter.name]);
}

async function typeOther(page: Page, locale: Locale, value: string) {
  await page.getByRole("radio", { name: text[locale].other }).check();
  await field(page, locale).fill(value);
  await page.getByRole("button", { name: text[locale].continue }).click();
}

/** Presses Tab until the element has the focus (at most 40 times). The test uses only the keyboard. */
async function tabTo(page: Page, target: Locator, key = "Tab") {
  for (let i = 0; i < 40 && !(await target.evaluate((element) => element === document.activeElement)); i++) await page.keyboard.press(key);
  await expect(target).toBeFocused();
}

// K1: a preset amount or a typed amount; an invalid amount shows a clear error that a screen reader announces.
for (const locale of locales) {
  const t = text[locale];

  test(`K1 /${locale} no amount is selected at the start, and each preset amount goes to the review page`, async ({ page }) => {
    for (const amount of ["20", "50", "100"]) {
      await page.goto(amountStep(locale));
      await expect(page.getByRole("group", { name: t.legend }).getByRole("radio")).toHaveCount(4);
      await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
      await expect(field(page, locale)).toHaveCount(0);
      await page.getByRole("radio", { name: rm(amount) }).check();
      await page.getByRole("button", { name: t.continue }).click();
      await expect(page).toHaveURL(review(locale, `?amount=${amount}`));
      await expectSummary(page, locale, amount);
    }
  });

  for (const [typed, query, shown] of [
    ["25.50", "25.5", "25.50"],
    ["5", "5", "5"],
    ["10000", "10000", "10,000"],
    ["RM 25", "25", "25"],
    [" 20 ", "20", "20"],
  ] as const) {
    test(`K1 /${locale} the typed amount "${typed}" goes to the review page as ${rm(shown)}`, async ({ page }) => {
      await page.goto(amountStep(locale));
      await page.getByRole("radio", { name: t.other }).check();
      await expect(field(page, locale)).toHaveAccessibleDescription(t.hint);
      await field(page, locale).fill(typed);
      await page.getByRole("button", { name: t.continue }).click();
      await expect(page).toHaveURL(review(locale, `?amount=${query}`));
      await expectSummary(page, locale, shown);
    });
  }

  for (const [typed, error] of [
    ["", "required"],
    ["0", "min"],
    ["4.99", "min"],
    ["-5", "format"],
    ["abc", "format"],
    ["25.555", "format"],
    ["1e3", "format"],
    ["10000.01", "max"],
    ["99999999999999999999", "max"],
  ] as const) {
    test(`K1 /${locale} the typed amount "${typed}" shows the ${error} error as an alert on the field`, async ({ page }) => {
      await page.goto(amountStep(locale));
      await page.getByRole("radio", { name: t.other }).check();
      // No alert before the submit: the alert comes into the page with the error, so a screen reader says it.
      await expect(mainAlert(page)).toHaveCount(0);
      await field(page, locale).fill(typed);
      await page.getByRole("button", { name: t.continue }).click();
      await expect(mainAlert(page)).toHaveText(t[error]);
      await expect(mainAlert(page).locator('svg[data-icon="danger"]')).toBeVisible();
      await expect(mainAlert(page)).toBeVisible();
      await expect(field(page, locale)).toBeFocused();
      await expect(field(page, locale)).toHaveAttribute("aria-invalid", "true");
      await expect(field(page, locale)).toHaveAccessibleDescription(`${t[error]} ${t.hint}`);
      await expect(field(page, locale)).toHaveValue(typed);
      await expect(page).toHaveURL(amountStep(locale));
    });
  }

  test(`K1 /${locale} without a choice, an alert on the group shows and the focus goes to the first amount`, async ({ page }) => {
    await page.goto(amountStep(locale));
    await expect(mainAlert(page)).toHaveCount(0);
    await page.getByRole("button", { name: t.continue }).click();
    await expect(mainAlert(page)).toHaveText(t.choose);
    await expect(page.getByRole("group", { name: t.legend })).toHaveAccessibleDescription(t.choose);
    await expect(page.getByRole("radio", { name: rm("20") })).toBeFocused();
    await expect(page).toHaveURL(amountStep(locale));
  });

  test(`K1 /${locale} a correction removes the error, and a new invalid amount shows its own error`, async ({ page }) => {
    await page.goto(amountStep(locale));
    await typeOther(page, locale, "abc");
    await expect(mainAlert(page)).toHaveText(t.format);
    await field(page, locale).fill("1");
    await expect(mainAlert(page)).toHaveCount(0);
    await expect(field(page, locale)).not.toHaveAttribute("aria-invalid", "true");
    await page.getByRole("button", { name: t.continue }).click();
    await expect(mainAlert(page)).toHaveText(t.min);
    await field(page, locale).fill("30");
    await page.getByRole("button", { name: t.continue }).click();
    await expect(page).toHaveURL(review(locale, "?amount=30"));
    await expectSummary(page, locale, "30");
  });

  test(`K1 /${locale} a donor selects, corrects, checks and changes the amount with the keyboard only`, async ({ page }) => {
    await page.goto(amountStep(locale));
    const radios = page.getByRole("radio");
    await tabTo(page, radios.first());
    await page.keyboard.press("Space");
    await expect(page.getByRole("radio", { name: rm("20") })).toBeChecked();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("radio", { name: rm("50") })).toBeChecked();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("radio", { name: t.other })).toBeChecked();
    await page.keyboard.press("Tab");
    await expect(field(page, locale)).toBeFocused();
    await page.keyboard.type("abc");
    await page.keyboard.press("Enter");
    await expect(mainAlert(page)).toHaveText(t.format);
    await expect(field(page, locale)).toBeFocused();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("30");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(review(locale, "?amount=30"));
    await expectSummary(page, locale, "30");

    await tabTo(page, page.getByRole("link", { name: t.back }));
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(amountStep(locale) + "?amount=30");
    await expect(page.getByRole("radio", { name: t.other })).toBeChecked();
    await expect(field(page, locale)).toHaveValue("30");
    await tabTo(page, page.getByRole("radio", { name: t.other }));
    await page.keyboard.press("ArrowUp");
    await expect(page.getByRole("radio", { name: rm("100") })).toBeChecked();
    await tabTo(page, page.getByRole("button", { name: t.continue }));
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(review(locale, "?amount=100"));
    await expectSummary(page, locale, "100");

    await tabTo(page, page.getByRole("link", { name: t.change }));
    await page.keyboard.press("Enter");
    await expect(page.getByRole("radio", { name: rm("100") })).toBeChecked();
  });
}

// K1, the comma rules (Daniel, choice A): a comma between thousands is valid; a comma in another place gets its own error.
for (const locale of locales) {
  const t = text[locale];
  test(`K1 /${locale} a comma between thousands is valid, and a wrong comma says to use a full stop for cents`, async ({ page }) => {
    for (const [typed, query, shown] of [
      ["1,000", "1000", "1,000"],
      ["10,000", "10000", "10,000"],
      ["1,000.50", "1000.5", "1,000.50"],
      ["10,000.00", "10000", "10,000"],
    ] as const) {
      await page.goto(amountStep(locale));
      await typeOther(page, locale, typed);
      // The URL keeps a plain number, and the review page formats it.
      await expect(page, typed).toHaveURL(review(locale, `?amount=${query}`));
      await expectSummary(page, locale, shown);
    }

    for (const typed of ["25,50", "1,00", "10,00,0", "1,0000"]) {
      await page.goto(amountStep(locale));
      await typeOther(page, locale, typed);
      const alert = mainAlert(page);
      if (locale === "en") await expect(alert, typed).toHaveText(text.en.comma);
      // The Malay text comes from the message file of the coder: it is not the number error, and it gives 25.50.
      else await expect(alert, typed).toHaveText(/25\.50/);
      const message = (await alert.textContent())!;
      expect(message, typed).not.toBe(t.format);
      if (locale === "ms") expect(message, typed).not.toBe(text.en.comma);
      await expect(alert.locator('svg[data-icon="danger"]')).toBeVisible();
      await expect(field(page, locale)).toBeFocused();
      await expect(field(page, locale)).toHaveAttribute("aria-invalid", "true");
      await expect(field(page, locale)).toHaveAccessibleDescription(`${message} ${t.hint}`);
      await expect(page).toHaveURL(amountStep(locale));
    }

    await page.goto(amountStep(locale));
    await typeOther(page, locale, "10,000.01");
    await expect(mainAlert(page)).toHaveText(t.max);
    await field(page, locale).fill("10,000.001");
    await page.getByRole("button", { name: t.continue }).click();
    await expect(mainAlert(page)).toHaveText(t.format);
  });
}

for (const width of widths) {
  test(`K1 comma proof at ${width} CSS px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(amountStep("en"));
    await typeOther(page, "en", "25,50");
    await expect(mainAlert(page)).toHaveText(text.en.comma);
    await proof(page, `k1-comma-error-${width}`, page.getByRole("heading", { level: 1 }));
    await field(page, "en").fill("1,000");
    await page.getByRole("button", { name: text.en.continue }).click();
    await expectSummary(page, "en", "1,000");
    await proof(page, `k1-comma-review-${width}`, page.getByRole("heading", { level: 1 }));
  });
}

for (const width of widths) {
  test(`K1 proof at ${width} CSS px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(amountStep("en"));
    await typeOther(page, "en", "abc");
    await expect(mainAlert(page)).toHaveText(text.en.format);
    await proof(page, `k1-${width}`, page.getByRole("heading", { level: 1 }));
  });
}

// K2: the review page shows the amount, the campaign and the shelter. Back keeps the amount.
test("K2 /en and /ms the review page of each campaign shows the amount, the campaign and the shelter", async ({ page }) => {
  for (const locale of locales) {
    for (const view of campaignViews) {
      await page.goto(review(locale, "?amount=20", view.campaign.id));
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(text[locale].reviewTitle);
      await expectSummary(page, locale, "20", view);
    }
  }
});

const backWays = {
  "the browser Back button": (page: Page) => page.goBack(),
  "the Back link": (page: Page, locale: Locale) => page.getByRole("link", { name: text[locale].back }).click(),
  "the Change link": (page: Page, locale: Locale) => page.getByRole("link", { name: text[locale].change }).click(),
};

for (const locale of locales) {
  const t = text[locale];
  for (const [way, goBack] of Object.entries(backWays)) {
    test(`K2 /${locale} ${way} keeps a preset amount, and the donor changes it`, async ({ page }) => {
      await page.goto(amountStep(locale));
      await page.getByRole("radio", { name: rm("50") }).check();
      await page.getByRole("button", { name: t.continue }).click();
      await expectSummary(page, locale, "50");
      await goBack(page, locale);
      await expect(page).toHaveURL(amountStep(locale) + "?amount=50");
      await expect(page.getByRole("radio", { name: rm("50") })).toBeChecked();
      await expect(page.getByRole("radio", { checked: true })).toHaveCount(1);
      await page.getByRole("radio", { name: rm("100") }).check();
      await page.getByRole("button", { name: t.continue }).click();
      await expect(page).toHaveURL(review(locale, "?amount=100"));
      await expectSummary(page, locale, "100");
    });

    test(`K2 /${locale} ${way} keeps a typed amount, and the donor changes it`, async ({ page }) => {
      await page.goto(amountStep(locale, "bella-leg-surgery"));
      await typeOther(page, locale, "25.50");
      const bella = campaignViews.find((view) => view.campaign.id === "bella-leg-surgery")!;
      await expectSummary(page, locale, "25.50", bella);
      await goBack(page, locale);
      await expect(page).toHaveURL(amountStep(locale, "bella-leg-surgery") + "?amount=25.5");
      await expect(page.getByRole("radio", { name: t.other })).toBeChecked();
      await expect(field(page, locale)).toHaveValue("25.5");
      await field(page, locale).fill("40");
      await page.getByRole("button", { name: t.continue }).click();
      await expect(page).toHaveURL(review(locale, "?amount=40", "bella-leg-surgery"));
      await expectSummary(page, locale, "40", bella);
    });
  }

  test(`K2 /${locale} a reload of the review page and of the amount step keeps the amount`, async ({ page }) => {
    await page.goto(amountStep(locale));
    await typeOther(page, locale, "77");
    await expect(page).toHaveURL(review(locale, "?amount=77"));
    await page.reload();
    await expectSummary(page, locale, "77");
    await page.goBack();
    await expect(field(page, locale)).toHaveValue("77");
    await page.reload();
    await expect(page.getByRole("radio", { name: t.other })).toBeChecked();
    await expect(field(page, locale)).toHaveValue("77");
  });
}

for (const query of ["", "?amount=", "?amount=abc", "?amount=0", "?amount=4.99", "?amount=10000.01", "?amount=-5", "?amount=20&amount=30"]) {
  test(`K2 the review page with no valid amount (${query || "no query"}) opens the amount step with no amount`, async ({ page }) => {
    await page.goto(review("en", query));
    await expect(page).toHaveURL(amountStep("en"));
    await expect(page.getByRole("group", { name: text.en.legend })).toBeVisible();
    await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
  });
}

for (const width of widths) {
  test(`K2 proof at ${width} CSS px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(amountStep("en"));
    await typeOther(page, "en", "25.50");
    await expectSummary(page, "en", "25.50");
    await proof(page, `k2-${width}`, page.getByRole("heading", { level: 1 }));
  });
}

// K3: the simulation notice on the amount step and the review page, in en and ms.
async function expectNotice(page: Page, locale: Locale) {
  const notice = page.getByRole("main").getByRole("status").filter({ hasText: text[locale].noticeTitle });
  await expect(notice).toHaveCount(1);
  await expect(notice).toBeVisible();
  await expect(notice.getByText(text[locale].noticeTitle, { exact: true })).toBeVisible();
  await expect(notice.getByText(text[locale].simulated, { exact: true })).toBeVisible();
  await expect(notice.getByText(text[locale].noticeText, { exact: true })).toBeVisible();
}

for (const locale of locales) {
  for (const width of widths) {
    test(`K3 /${locale} at ${width} CSS px the notice shows on the amount step, with an error, and on the review page`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(amountStep(locale));
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expectNotice(page, locale);
      await page.getByRole("button", { name: text[locale].continue }).click();
      await expect(mainAlert(page)).toHaveText(text[locale].choose);
      await expectNotice(page, locale);
      await page.getByRole("radio", { name: rm("20") }).check();
      await page.getByRole("button", { name: text[locale].continue }).click();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(text[locale].reviewTitle);
      await expectNotice(page, locale);
      if (locale === "ms") {
        await page.goto(amountStep("ms"));
        await proof(page, `k3-${width}`, page.getByRole("heading", { level: 1 }));
        await page.goto(review("ms", "?amount=20"));
        await proof(page, `k3-review-${width}`, page.getByRole("heading", { level: 1 }));
      }
    });
  }
}

// K4: the flow asks for no account and no card data, and no recurring option is selected.
const forbiddenControl = /sign in|sign up|log in|login|register|account|card|password|daftar|masuk|akaun|kad|kata laluan/i;
const recurring = /monthly|every month|recurring|subscri|bulanan|setiap bulan|berulang|langgan/i;

async function expectNoAccountOrCard(page: Page) {
  await expect(page.locator('input[type="password"], input[type="email"], input[type="tel"], input[type="checkbox"], [autocomplete^="cc-"], textarea')).toHaveCount(0);
  for (const role of ["link", "button"] as const) {
    const names = await page.getByRole(role).evaluateAll((elements) => elements.map((element) => element.textContent ?? ""));
    for (const name of names) expect(name, `${role} "${name}"`).not.toMatch(forbiddenControl);
  }
}

for (const locale of locales) {
  const t = text[locale];
  test(`K4 /${locale} the donor goes from the amount to the receipt with no account, no card field and no recurring option`, async ({ page }) => {
    await page.goto(amountStep(locale));
    await expectNoAccountOrCard(page);
    await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
    await page.getByRole("radio", { name: t.other }).check();
    // The only fields of the amount step: the three preset amounts, Another amount and the amount field.
    await expect(page.getByRole("main").locator("input, select, textarea")).toHaveCount(5);
    const labels = await page.getByRole("main").getByRole("radio").evaluateAll((radios) => radios.map((radio) => radio.closest("label")?.textContent));
    expect(labels).toEqual([rm("20"), rm("50"), rm("100"), t.other]);
    await expect(page.getByRole("main")).not.toContainText(recurring);
    await expectNoAccountOrCard(page);
    await field(page, locale).fill("25");
    await page.getByRole("button", { name: t.continue }).click();

    await expect(page).toHaveURL(review(locale, "?amount=25"));
    await expect(page.getByRole("main").locator("input, select, textarea")).toHaveCount(0);
    await expect(page.getByRole("main")).not.toContainText(recurring);
    await expectNoAccountOrCard(page);
    await page.getByRole("button", { name: t.confirm }).click();

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.receipt);
    await expect(page.getByRole("main").locator("input, select, textarea")).toHaveCount(0);
    await expectNoAccountOrCard(page);
  });
}

for (const width of widths) {
  test(`K4 proof at ${width} CSS px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(amountStep("en"));
    await page.getByRole("radio", { name: text.en.other }).check();
    await expectNoAccountOrCard(page);
    await proof(page, `k4-${width}`, page.getByRole("heading", { level: 1 }));
  });
}

// K5: axe finds no critical or serious issue in the flow, in en and ms, in each theme, with and without the settings.
const wcagTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const states: Record<string, (page: Page, locale: Locale) => Promise<void>> = {
  "the amount step": async (page, locale) => {
    await page.goto(amountStep(locale));
    await expect(page.getByRole("group", { name: text[locale].legend }).getByRole("radio")).toHaveCount(4);
  },
  "the amount step with Another amount": async (page, locale) => {
    await page.goto(amountStep(locale));
    await page.getByRole("radio", { name: text[locale].other }).check();
  },
  "the amount step with an amount error": async (page, locale) => {
    await page.goto(amountStep(locale));
    await typeOther(page, locale, "abc");
    await expect(mainAlert(page)).toHaveText(text[locale].format);
  },
  "the amount step with no choice": async (page, locale) => {
    await page.goto(amountStep(locale));
    await page.getByRole("button", { name: text[locale].continue }).click();
    await expect(mainAlert(page)).toHaveText(text[locale].choose);
  },
  "the review page": async (page, locale) => {
    await page.goto(review(locale, "?amount=25.5"));
    await expectSummary(page, locale, "25.50");
  },
};

for (const mode of settingModes) {
  for (const locale of locales) {
    for (const [state, open] of Object.entries(states)) {
      test(`K5 /${locale} ${state} has no critical or serious axe issue in each theme (${mode.name})`, async ({ page }) => {
        await saveSettings(page, mode.storage);
        await open(page, locale);
        const select = page.getByRole("banner").getByRole("combobox");
        const themes = await select.locator("option").evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value));
        expect(themes.length).toBeGreaterThan(1);
        for (const theme of themes) {
          await select.selectOption(theme);
          const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze();
          const issues = results.violations
            .filter((violation) => violation.impact === "critical" || violation.impact === "serious")
            .map((violation) => ({ id: violation.id, targets: violation.nodes.map((node) => node.target.join(" ")) }));
          expect(issues, `theme ${theme}`).toEqual([]);
        }
      });
    }
  }
}

/** Each element is visible, is in the width of the viewport, and the page has no horizontal scroll. */
async function expectInView(page: Page, locators: Locator[]) {
  const width = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  for (const locator of locators) {
    await expect(locator).toBeVisible();
    const box = (await locator.boundingBox())!;
    expect(box.x, String(locator)).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, String(locator)).toBeLessThanOrEqual(width + 0.5);
  }
}

/** A primary touch target is 44×44 CSS px or more (memory #2125). */
async function expectTarget(locator: Locator) {
  const box = (await locator.boundingBox())!;
  expect(box.width, String(locator)).toBeGreaterThanOrEqual(44);
  expect(box.height, String(locator)).toBeGreaterThanOrEqual(44);
}

// K5 also: small screens and 200% zoom (640×360) keep the notice, the error, the controls and the summary visible.
for (const viewport of [{ width: 320, height: 640 }, { width: 640, height: 360 }]) {
  for (const mode of settingModes) {
    for (const locale of locales) {
      const t = text[locale];
      test(`K5 /${locale} at ${viewport.width}×${viewport.height} the flow keeps its content visible and its targets large (${mode.name})`, async ({ page }) => {
        await page.setViewportSize(viewport);
        await saveSettings(page, mode.storage);
        await page.goto(amountStep(locale));
        await typeOther(page, locale, "abc");
        await expect(mainAlert(page)).toHaveText(t.format);
        const main = page.getByRole("main");
        const notice = main.getByRole("status").filter({ hasText: t.noticeTitle });
        const choices = main.locator("label").filter({ has: page.getByRole("radio") });
        const nav = page.getByRole("navigation").getByRole("link");
        await expect(choices).toHaveCount(4);
        await expectInView(page, [
          notice.getByText(t.noticeTitle, { exact: true }),
          notice.getByText(t.noticeText, { exact: true }),
          mainAlert(page),
          ...(await choices.all()),
          field(page, locale),
          main.getByText(t.hint, { exact: true }),
          page.getByRole("button", { name: t.continue }),
          ...(await nav.all()),
        ]);
        for (const target of [...(await choices.all()), field(page, locale), page.getByRole("button", { name: t.continue })]) await expectTarget(target);

        await field(page, locale).fill("25.50");
        await page.getByRole("button", { name: t.continue }).click();
        await expectSummary(page, locale, "25.50");
        await expectInView(page, [
          main.getByRole("status").filter({ hasText: t.noticeTitle }),
          ...(await main.locator("dl dt, dl dd").all()),
          page.getByRole("link", { name: t.back }),
          page.getByRole("button", { name: t.confirm }),
          ...(await nav.all()),
        ]);
        await expectTarget(page.getByRole("button", { name: t.confirm }));
      });
    }
  }
}

for (const width of widths) {
  test(`K5 proof at ${width} CSS px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(amountStep("ms"));
    await page.getByRole("banner").getByRole("combobox").selectOption("high-contrast");
    await typeOther(page, "ms", "abc");
    await expect(mainAlert(page)).toHaveText(text.ms.format);
    const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze();
    expect(results.violations.filter((violation) => violation.impact === "critical" || violation.impact === "serious")).toEqual([]);
    await proof(page, `k5-${width}`, page.getByRole("heading", { level: 1 }));
  });
}
