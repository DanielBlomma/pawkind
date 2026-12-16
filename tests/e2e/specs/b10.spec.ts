import path from "node:path";

import AxeBuilder from "@axe-core/playwright";
import { expect, test as base, type Locator, type Page } from "@playwright/test";

import { saveSettings, settingModes } from "./pages";

/** The acceptance tests of the Confirm action, the simulated receipt and Follow and Sponsor (B-10, criteria 1 to 5). */

type Locale = "en" | "ms";

// Each test fails on a page error, a console error or a dialog (for example a "leave this page?" question).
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

/** The screenshots of the proof go to BEVIS_DIR, only when it is set. The picture is the viewport at the given element. */
async function proof(page: Page, name: string, at: Locator, block: ScrollLogicalPosition = "start") {
  const dir = process.env.BEVIS_DIR;
  if (!dir) return;
  await at.evaluate((element, position) => element.scrollIntoView({ block: position }), block);
  await page.screenshot({ path: path.join(dir, `${name}.png`) });
}

const widths = [1280, 390] as const;

// formatMoney puts a no-break space after RM.
const rm = (amount: string) => `RM ${amount}`;

/** The texts that the donor must see, as literal strings, so a run on old code fails on the page and not in a helper. */
const text = {
  en: {
    continue: "Continue to check",
    other: "Another amount",
    field: "Amount in RM",
    confirm: "Confirm simulated donation",
    confirming: "Confirming…",
    receiptTitle: "Thank you for your donation",
    pageTitle: "Simulated receipt – PawKind demo",
    reference: "Receipt reference",
    amount: "Amount",
    campaign: "Campaign",
    date: "Date",
    payment: "Payment",
    simulated: "Simulated",
    milo: "Vaccines for Milo",
    bella: "Leg surgery for Bella",
    newYear: "1 January 2027",
    nextTitle: "What next (optional)",
    follow: "Follow this animal",
    following: "Following this animal",
    followingText: "You follow Milo in this browser. Push the button again to stop.",
    sponsor: "Sponsor",
    discover: "Back to Discover",
    notFound: "We cannot find this receipt",
    backToCampaign: "Back to the campaign",
    confirmError: "We could not confirm the donation, because this browser does not let the demo keep the receipt. Try again.",
    followError: "We could not save the follow, because this browser does not let the demo keep it. Try again.",
    sponsorTitle: "Sponsor Milo",
    sponsorLater: "Monthly sponsorship comes in a later version of the demo. This page takes no money.",
    language: "English",
  },
  ms: {
    continue: "Teruskan untuk semak",
    other: "Jumlah lain",
    field: "Jumlah dalam RM",
    confirm: "Sahkan derma simulasi",
    confirming: "Sedang mengesahkan…",
    receiptTitle: "Terima kasih atas derma anda",
    pageTitle: "Resit simulasi – Demo PawKind",
    reference: "Rujukan resit",
    amount: "Jumlah",
    campaign: "Kempen",
    date: "Tarikh",
    payment: "Pembayaran",
    simulated: "Simulasi",
    milo: "Vaksin untuk Milo",
    bella: "Pembedahan kaki untuk Bella",
    newYear: "1 Januari 2027",
    nextTitle: "Seterusnya (pilihan)",
    follow: "Ikuti haiwan ini",
    following: "Sedang mengikuti haiwan ini",
    followingText: "Anda mengikuti Milo dalam pelayar ini. Tekan butang sekali lagi untuk berhenti.",
    sponsor: "Taja",
    discover: "Kembali ke Teroka",
    notFound: "Kami tidak dapat mencari resit ini",
    backToCampaign: "Kembali ke kempen",
    confirmError: "Kami tidak dapat mengesahkan derma ini kerana pelayar ini tidak membenarkan demo menyimpan resit. Cuba lagi.",
    followError: "Kami tidak dapat menyimpan ikutan ini kerana pelayar ini tidak membenarkan demo menyimpannya. Cuba lagi.",
    sponsorTitle: "Taja Milo",
    sponsorLater: "Tajaan bulanan akan datang dalam versi demo yang akan datang. Halaman ini tidak mengambil wang.",
    language: "Bahasa Melayu",
  },
} as const;

const referencePattern = /^SIM-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/;

/** The receipts in the sessionStorage of the tab. */
async function storedReceipts(page: Page): Promise<{ reference: string; campaignId: string; amount: number }[]> {
  return page.evaluate(() => Object.values(JSON.parse(sessionStorage.getItem("pawkind-receipts") ?? "{}")));
}

/** The value of one row of the receipt summary, found by its term. */
const row = (page: Page, term: string) =>
  page.locator(".donate-summary > div").filter({ has: page.getByRole("term").getByText(term, { exact: true }) }).getByRole("definition");

/** Waits for the receipt page of the campaign and gives the reference from the URL. */
async function receiptReference(page: Page, locale: Locale, campaignId = "milo-vaccines") {
  await expect(page).toHaveURL(new RegExp(`/${locale}/campaigns/${campaignId}/donate/receipt\\?ref=SIM-[^&]+$`));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(text[locale].receiptTitle);
  const reference = new URL(page.url()).searchParams.get("ref")!;
  expect(reference).toMatch(referencePattern);
  return reference;
}

/** The donor chooses an amount on the amount step and goes to the review page (with the mouse or touch). */
async function chooseAmount(page: Page, locale: Locale, amount: string) {
  const preset = page.getByRole("radio", { name: rm(amount), exact: true });
  if (["20", "50", "100"].includes(amount)) {
    await preset.check();
  } else {
    await page.getByRole("radio", { name: text[locale].other }).check();
    await page.getByRole("textbox", { name: text[locale].field }).fill(amount);
  }
  await page.getByRole("button", { name: text[locale].continue }).click();
  await expect(page.getByRole("button", { name: text[locale].confirm })).toBeVisible();
}

const confirmButton = (page: Page, locale: Locale) => page.getByRole("button", { name: text[locale].confirm });

/** Presses Tab until the target has the focus. Only the keyboard moves the focus. */
async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((element) => element === document.activeElement).catch(() => false)) return;
  }
  throw new Error(`Tab did not reach ${target}`);
}

/** The receipt route never answers, as on a very slow network. */
async function holdReceiptRoute(page: Page) {
  await page.route(/\/donate\/receipt\?/, () => new Promise(() => {}));
}

test.describe("K1: one confirmation gives one receipt with a reference, the amount in RM, the campaign and the date", () => {
  for (const locale of ["en", "ms"] as const) {
    test(`/${locale} the receipt shows the reference, the amount, the campaign and the date of one confirmation`, async ({ page }) => {
      await page.goto(`/${locale}/campaigns/milo-vaccines/donate`);
      await chooseAmount(page, locale, "20");
      await confirmButton(page, locale).click();
      const reference = await receiptReference(page, locale);
      const t = text[locale];

      await expect(row(page, t.reference)).toHaveText(reference);
      await expect(row(page, t.amount)).toHaveText(rm("20"));
      await expect(row(page, t.campaign)).toHaveText(t.milo);
      const today = await page.evaluate((tag) => new Intl.DateTimeFormat(tag, { dateStyle: "long" }).format(new Date()), `${locale}-MY`);
      await expect(row(page, t.date)).toHaveText(today);
      for (const term of [t.reference, t.amount, t.campaign, t.date]) await expect(row(page, term)).toBeVisible();
      expect(await storedReceipts(page)).toEqual([expect.objectContaining({ reference, campaignId: "milo-vaccines", amount: 20 })]);
    });
  }

  test.describe("in Kuala Lumpur at 00:30 on 1 January 2027", () => {
    test.use({ timezoneId: "Asia/Kuala_Lumpur" });

    for (const locale of ["en", "ms"] as const) {
      test(`/${locale} the receipt date is the local date of the donor`, async ({ page }) => {
        // 16:30 UTC on 31 December is 00:30 on 1 January in Malaysia (UTC+8).
        await page.clock.setFixedTime(new Date("2026-12-31T16:30:00Z"));
        await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=20`);
        await confirmButton(page, locale).click();
        await receiptReference(page, locale);
        await expect(row(page, text[locale].date)).toHaveText(text[locale].newYear);
        await expect(row(page, text[locale].date).locator("time")).toHaveAttribute("datetime", "2027-01-01");
      });
    }
  });

  test("two donations to two campaigns give two receipts, and each receipt shows its own campaign and amount", async ({ page }) => {
    await page.goto("/en/campaigns/milo-vaccines/donate");
    await chooseAmount(page, "en", "20");
    await confirmButton(page, "en").click();
    const milo = await receiptReference(page, "en");

    await page.goto("/en/campaigns/bella-leg-surgery/donate");
    await chooseAmount(page, "en", "35.50");
    await confirmButton(page, "en").click();
    const bella = await receiptReference(page, "en", "bella-leg-surgery");
    expect(bella).not.toBe(milo);
    await expect(row(page, "Amount")).toHaveText(rm("35.50"));
    await expect(row(page, "Campaign")).toHaveText(text.en.bella);

    expect(await storedReceipts(page)).toEqual([
      expect.objectContaining({ reference: milo, campaignId: "milo-vaccines", amount: 20 }),
      expect.objectContaining({ reference: bella, campaignId: "bella-leg-surgery", amount: 35.5 }),
    ]);

    await page.goto(`/en/campaigns/milo-vaccines/donate/receipt?ref=${milo}`);
    await expect(row(page, "Receipt reference")).toHaveText(milo);
    await expect(row(page, "Amount")).toHaveText(rm("20"));
    await expect(row(page, "Campaign")).toHaveText(text.en.milo);

    // The reference of Milo with the campaign of Bella is not a receipt.
    await page.goto(`/en/campaigns/bella-leg-surgery/donate/receipt?ref=${milo}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(text.en.notFound);
    await expect(page.locator(".donate-summary")).toHaveCount(0);
    expect(await storedReceipts(page)).toHaveLength(2);
  });

  test("the largest amount shows as RM 10,000 on the receipt", async ({ page }) => {
    await page.goto("/en/campaigns/milo-vaccines/donate");
    await chooseAmount(page, "en", "10,000");
    await confirmButton(page, "en").click();
    await receiptReference(page, "en");
    await expect(row(page, "Amount")).toHaveText(rm("10,000"));
    expect(await storedReceipts(page)).toEqual([expect.objectContaining({ amount: 10000 })]);
  });

  for (const width of widths) {
    test(`k1 proof at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
      await confirmButton(page, "en").click();
      await receiptReference(page, "en");
      await expect(page.locator(".donate-summary")).toBeVisible();
      await proof(page, `k1-${width}`, page.locator(".donate-summary"));
    });
  }
});

test.describe("K2: a double click or a reload of the confirm step does not make a second receipt", () => {
  test("a double click on Confirm makes one receipt", async ({ page }) => {
    await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
    await confirmButton(page, "en").dblclick();
    const reference = await receiptReference(page, "en");
    await expect(row(page, "Receipt reference")).toHaveText(reference);
    expect(await storedReceipts(page)).toEqual([expect.objectContaining({ reference })]);
  });

  test("a click and two more Enter presses on Confirm during a slow navigation make one receipt", async ({ page }) => {
    await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
    await holdReceiptRoute(page);
    await confirmButton(page, "en").click();
    const pending = page.getByRole("button", { name: text.en.confirming });
    await expect(pending).toBeVisible();
    // Playwright does not click an aria-disabled button, so the donor presses Enter on it two more times.
    await expect(pending).toBeFocused();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await expect(pending).toBeVisible();
    expect(await storedReceipts(page)).toHaveLength(1);
  });

  test("a reload of the review page before Confirm makes no receipt", async ({ page }) => {
    await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
    await expect(confirmButton(page, "en")).toBeVisible();
    await page.reload();
    await expect(confirmButton(page, "en")).toBeVisible();
    expect(await storedReceipts(page)).toHaveLength(0);
  });

  test("a reload of the review page after Confirm, then Confirm again, gives the same receipt", async ({ page }) => {
    await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
    await holdReceiptRoute(page);
    await confirmButton(page, "en").click();
    await expect(page).toHaveURL(/\/donate\/review\?amount=20&ref=SIM-/);
    const first = new URL(page.url()).searchParams.get("ref");
    expect(await storedReceipts(page)).toHaveLength(1);

    await page.unrouteAll({ behavior: "ignoreErrors" });
    await page.reload();
    await confirmButton(page, "en").click();
    expect(await receiptReference(page, "en")).toBe(first);
    await expect(row(page, "Receipt reference")).toHaveText(first!);
    expect(await storedReceipts(page)).toHaveLength(1);
  });

  test("a reload of the receipt shows the same receipt and makes no second one", async ({ page }) => {
    await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
    await confirmButton(page, "en").click();
    const reference = await receiptReference(page, "en");
    await page.reload();
    await expect(row(page, "Receipt reference")).toHaveText(reference);
    expect(await storedReceipts(page)).toEqual([expect.objectContaining({ reference })]);
  });

  test("Back after the confirmation goes to the amount step, and Forward shows the same receipt", async ({ page }) => {
    await page.goto("/en/campaigns/milo-vaccines/donate");
    await chooseAmount(page, "en", "20");
    await confirmButton(page, "en").click();
    const reference = await receiptReference(page, "en");

    await page.goBack();
    await expect(page).toHaveURL("/en/campaigns/milo-vaccines/donate?amount=20");
    await expect(page.getByRole("radio", { name: rm("20"), exact: true })).toBeChecked();
    await expect(confirmButton(page, "en")).toHaveCount(0);
    expect(await storedReceipts(page)).toHaveLength(1);

    await page.goForward();
    expect(await receiptReference(page, "en")).toBe(reference);
    await expect(row(page, "Receipt reference")).toHaveText(reference);
    expect(await storedReceipts(page)).toHaveLength(1);
  });

  test("Back, then Continue and Confirm again, is a new confirmation with a new receipt", async ({ page }) => {
    await page.goto("/en/campaigns/milo-vaccines/donate");
    await chooseAmount(page, "en", "20");
    await confirmButton(page, "en").click();
    const first = await receiptReference(page, "en");

    await page.goBack();
    await page.getByRole("button", { name: text.en.continue }).click();
    await expect(page).toHaveURL("/en/campaigns/milo-vaccines/donate/review?amount=20");
    await confirmButton(page, "en").click();
    const second = await receiptReference(page, "en");
    expect(second).not.toBe(first);
    await expect(row(page, "Receipt reference")).toHaveText(second);
    expect((await storedReceipts(page)).map((receipt) => receipt.reference)).toEqual([first, second]);
  });

  test("a direct open of the receipt URL in a new tab shows no receipt and makes none", async ({ page, context }) => {
    await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
    await confirmButton(page, "en").click();
    const reference = await receiptReference(page, "en");

    const other = await context.newPage();
    await other.goto(`/en/campaigns/milo-vaccines/donate/receipt?ref=${reference}`);
    await expect(other.getByRole("heading", { level: 1 })).toHaveText(text.en.notFound);
    await expect(other.locator(".donate-summary")).toHaveCount(0);
    await expect(other.getByRole("main").getByRole("link", { name: text.en.backToCampaign })).toHaveAttribute("href", "/en/campaigns/milo-vaccines");
    await expect(other.getByRole("main").getByRole("link", { name: text.en.discover })).toHaveAttribute("href", "/en");
    expect(await storedReceipts(other)).toHaveLength(0);
    expect(await storedReceipts(page)).toHaveLength(1);
  });

  test("a receipt URL with the reference two times shows no receipt, also when one of them has a receipt", async ({ page }) => {
    await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
    await confirmButton(page, "en").click();
    const reference = await receiptReference(page, "en");

    for (const query of [`?ref=${reference}&ref=SIM-AAAA-AAAA`, `?ref=SIM-AAAA-AAAA&ref=${reference}`]) {
      await page.goto(`/en/campaigns/milo-vaccines/donate/receipt${query}`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(text.en.notFound);
      await expect(page.locator(".donate-summary")).toHaveCount(0);
      expect(await storedReceipts(page)).toEqual([expect.objectContaining({ reference })]);
    }
  });

  for (const query of ["", "?ref="]) {
    test(`the receipt URL with "${query}" shows no receipt and makes none`, async ({ page }) => {
      await page.goto(`/en/campaigns/milo-vaccines/donate/receipt${query}`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(text.en.notFound);
      expect(await storedReceipts(page)).toHaveLength(0);
    });
  }

  for (const locale of ["en", "ms"] as const) {
    test(`/${locale} when the browser does not keep the receipt, an error shows, and one retry makes one receipt with the same reference`, async ({ page }) => {
      await page.addInitScript(() => {
        const setItem = Storage.prototype.setItem;
        (window as unknown as { blockReceipts: boolean }).blockReceipts = true;
        Storage.prototype.setItem = function (key: string, value: string) {
          if (key === "pawkind-receipts" && (window as unknown as { blockReceipts: boolean }).blockReceipts) {
            throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
          }
          return setItem.call(this, key, value);
        };
      });
      await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=20`);
      await confirmButton(page, locale).click();
      await expect(page.locator(".donate-error").getByText(text[locale].confirmError)).toBeVisible();
      await expect(page).toHaveURL(new RegExp(`/${locale}/campaigns/milo-vaccines/donate/review\\?amount=20&ref=SIM-`));
      const reference = new URL(page.url()).searchParams.get("ref");
      expect(await storedReceipts(page)).toHaveLength(0);

      await page.evaluate(() => {
        (window as unknown as { blockReceipts: boolean }).blockReceipts = false;
      });
      await confirmButton(page, locale).click();
      expect(await receiptReference(page, locale)).toBe(reference);
      expect(await storedReceipts(page)).toEqual([expect.objectContaining({ reference })]);
    });
  }

  for (const width of widths) {
    test(`k2 proof at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
      await confirmButton(page, "en").dblclick();
      const reference = await receiptReference(page, "en");
      await page.reload();
      await expect(row(page, "Receipt reference")).toHaveText(reference);
      expect(await storedReceipts(page)).toHaveLength(1);
      await proof(page, `k2-${width}`, page.locator(".donate-summary"));
    });
  }
});

test.describe("K3: the receipt shows the word Simulated as text in en and ms", () => {
  for (const locale of ["en", "ms"] as const) {
    test(`/${locale} the receipt shows "${text[locale].simulated}" as visible text in the notice and the payment row`, async ({ page }) => {
      await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=20`);
      await confirmButton(page, locale).click();
      await receiptReference(page, locale);
      await expect(page).toHaveTitle(text[locale].pageTitle);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);

      const label = page.locator(".donate-notice").getByText(text[locale].simulated, { exact: true });
      await expect(label).toBeVisible();
      await expect(row(page, text[locale].payment)).toHaveText(text[locale].simulated);
      await expect(row(page, text[locale].payment)).toBeVisible();
      // The word is text of the page (innerText), not a picture, a CSS content or only an accessible name.
      const words = await page.locator("main").evaluate((main) => (main as HTMLElement).innerText.split(/\s+/));
      expect(words.filter((word) => word === text[locale].simulated).length).toBeGreaterThanOrEqual(2);
    });
  }

  test("in the high-contrast theme, the Simulated label is visible", async ({ page }) => {
    await saveSettings(page, { "pawkind-theme": "high-contrast" });
    await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
    await confirmButton(page, "en").click();
    await receiptReference(page, "en");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "high-contrast");
    await expect(page.locator(".donate-notice").getByText("Simulated", { exact: true })).toBeVisible();
    await expect(row(page, "Payment")).toHaveText("Simulated");
  });

  test("a change of language on the receipt with the keyboard keeps the receipt and shows Simulasi", async ({ page }) => {
    await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
    await confirmButton(page, "en").click();
    const reference = await receiptReference(page, "en");

    await tabTo(page, page.getByRole("link", { name: text.ms.language }));
    await page.keyboard.press("Enter");
    expect(await receiptReference(page, "ms")).toBe(reference);
    await expect(page.locator("html")).toHaveAttribute("lang", "ms");
    await expect(row(page, "Rujukan resit")).toHaveText(reference);
    await expect(row(page, "Pembayaran")).toHaveText("Simulasi");
    await expect(page.locator(".donate-notice").getByText("Simulasi", { exact: true })).toBeVisible();
    expect(await storedReceipts(page)).toHaveLength(1);
  });

  for (const width of widths) {
    test(`k3 proof at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/ms/campaigns/milo-vaccines/donate/review?amount=20");
      await confirmButton(page, "ms").click();
      await receiptReference(page, "ms");
      await expect(page.locator(".donate-notice").getByText("Simulasi", { exact: true })).toBeVisible();
      await proof(page, `k3-${width}`, page.getByRole("heading", { level: 1 }));
    });
  }
});

test.describe("K4: Follow and Sponsor are optional, and the donor can leave the flow without them", () => {
  for (const locale of ["en", "ms"] as const) {
    test(`/${locale} the donor leaves the receipt with Back to Discover without Follow or Sponsor`, async ({ page }) => {
      await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=20`);
      await confirmButton(page, locale).click();
      await receiptReference(page, locale);
      const t = text[locale];
      await expect(page.getByRole("heading", { level: 2, name: t.nextTitle })).toBeVisible();
      await expect(page.getByRole("button", { name: t.follow })).toHaveAttribute("aria-pressed", "false");
      await expect(page.getByRole("main").getByRole("link", { name: t.sponsor, exact: true })).toHaveAttribute("href", `/${locale}/campaigns/milo-vaccines/sponsor`);
      // No required field on the receipt.
      await expect(page.locator("main").locator("input, select, textarea, [required]")).toHaveCount(0);

      await page.getByRole("main").getByRole("link", { name: t.discover }).click();
      await expect(page).toHaveURL(`/${locale}`);
      expect(await page.evaluate(() => localStorage.getItem("pawkind-follows"))).toBeNull();
      expect(await storedReceipts(page)).toHaveLength(1);
    });
  }

  test("the donor leaves the receipt with the Discover link of the header", async ({ page }) => {
    await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
    await confirmButton(page, "en").click();
    await receiptReference(page, "en");
    await page.getByRole("navigation").getByRole("link", { name: "Discover", exact: true }).click();
    await expect(page).toHaveURL("/en");
    expect(await page.evaluate(() => localStorage.getItem("pawkind-follows"))).toBeNull();
  });

  for (const locale of ["en", "ms"] as const) {
    test(`/${locale} Follow is a toggle that stays after a reload, and a second push stops it`, async ({ page }) => {
      await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=20`);
      await confirmButton(page, locale).click();
      await receiptReference(page, locale);
      const t = text[locale];
      const status = page.locator(".donate-follow").getByRole("status");

      await page.getByRole("button", { name: t.follow }).click();
      const following = page.getByRole("button", { name: t.following });
      await expect(following).toHaveAttribute("aria-pressed", "true");
      await expect(status).toHaveText(t.followingText);
      expect(await page.evaluate(() => localStorage.getItem("pawkind-follows"))).toBe('["milo"]');

      await page.reload();
      await expect(following).toHaveAttribute("aria-pressed", "true");
      await following.click();
      await expect(page.getByRole("button", { name: t.follow })).toHaveAttribute("aria-pressed", "false");
      await expect(status).toHaveText("");
      expect(await page.evaluate(() => localStorage.getItem("pawkind-follows"))).toBe("[]");
      expect(await storedReceipts(page)).toHaveLength(1);
    });

    test(`/${locale} Sponsor opens a page that takes no money, with a link back to the campaign`, async ({ page }) => {
      await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=20`);
      await confirmButton(page, locale).click();
      await receiptReference(page, locale);
      const t = text[locale];
      await page.getByRole("main").getByRole("link", { name: t.sponsor, exact: true }).click();
      await expect(page).toHaveURL(`/${locale}/campaigns/milo-vaccines/sponsor`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.sponsorTitle);
      await expect(page.getByText(t.sponsorLater)).toBeVisible();
      await expect(page.locator("main").locator("form, input, select, textarea, button")).toHaveCount(0);
      await expect(page.locator("main")).not.toContainText("RM");
      await page.getByRole("main").getByRole("link", { name: t.backToCampaign }).click();
      await expect(page).toHaveURL(`/${locale}/campaigns/milo-vaccines`);
      expect(await storedReceipts(page)).toHaveLength(1);
    });

    test(`/${locale} when the browser does not keep the follow, an error shows, and the donor can leave`, async ({ page }) => {
      await page.addInitScript(() => {
        const setItem = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key: string, value: string) {
          if (key === "pawkind-follows") throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
          return setItem.call(this, key, value);
        };
      });
      await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=20`);
      await confirmButton(page, locale).click();
      await receiptReference(page, locale);
      const t = text[locale];
      await page.getByRole("button", { name: t.follow }).click();
      await expect(page.locator(".donate-error").getByText(t.followError)).toBeVisible();
      await expect(page.getByRole("button", { name: t.follow })).toHaveAttribute("aria-pressed", "false");
      expect(await storedReceipts(page)).toHaveLength(1);
      await page.getByRole("main").getByRole("link", { name: t.discover }).click();
      await expect(page).toHaveURL(`/${locale}`);
    });

    test(`/${locale} at 390 CSS px, Confirm, Follow, Sponsor and Back to Discover are 44x44 CSS px or more`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=20`);
      const t = text[locale];
      const controls = [confirmButton(page, locale)];
      const confirmBox = await controls[0].boundingBox();
      await controls[0].click();
      await receiptReference(page, locale);
      const main = page.getByRole("main");
      const boxes = [
        ["confirm", confirmBox],
        ["follow", await main.getByRole("button", { name: t.follow }).boundingBox()],
        ["sponsor", await main.getByRole("link", { name: t.sponsor, exact: true }).boundingBox()],
        ["discover", await main.getByRole("link", { name: t.discover }).boundingBox()],
      ] as const;
      for (const [name, box] of boxes) {
        expect(box?.width, name).toBeGreaterThanOrEqual(44);
        expect(box?.height, name).toBeGreaterThanOrEqual(44);
      }
      // No horizontal scroll, and the receipt content is visible.
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
      for (const term of [t.reference, t.amount, t.campaign, t.date, t.payment]) await expect(row(page, term)).toBeVisible();
    });
  }

  for (const width of widths) {
    test(`k4 proof at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
      await confirmButton(page, "en").click();
      await receiptReference(page, "en");
      const next = page.getByRole("heading", { level: 2, name: text.en.nextTitle });
      await expect(next).toBeVisible();
      await expect(page.getByRole("button", { name: text.en.follow })).toHaveAttribute("aria-pressed", "false");
      await proof(page, `k4-${width}`, next);
    });
  }
});

test.describe("K5: the full donor journey from browse to receipt with the keyboard only", () => {
  // Records each mouse, pointer and wheel event in the tab. A click from the keyboard has detail 0 and no pointer type.
  async function recordMouse(page: Page) {
    await page.addInitScript(() => {
      const record = (type: string) => {
        const list = JSON.parse(sessionStorage.getItem("b10-mouse") ?? "[]") as string[];
        sessionStorage.setItem("b10-mouse", JSON.stringify([...list, type]));
      };
      for (const type of ["pointerdown", "pointerup", "mousedown", "mouseup", "dblclick", "wheel", "contextmenu"]) {
        window.addEventListener(type, () => record(type), true);
      }
      window.addEventListener("click", (event) => {
        if (event.detail > 0 || ("pointerType" in event && (event as PointerEvent).pointerType)) record("click");
      }, true);
    });
  }

  for (const [locale, width] of [["en", 1280], ["en", 390], ["ms", 390]] as const) {
    test(`/${locale} at ${width}: Discover, campaign, amount, review, Confirm, receipt and back to Discover with only the keyboard`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await recordMouse(page);
      const t = text[locale];
      await page.goto(`/${locale}`);

      await tabTo(page, page.getByRole("link", { name: t.milo }));
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(`/${locale}/campaigns/milo-vaccines`);

      await tabTo(page, page.getByRole("main").getByRole("link", { name: locale === "en" ? "Donate to Milo" : "Derma kepada Milo" }));
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(`/${locale}/campaigns/milo-vaccines/donate`);

      await tabTo(page, page.getByRole("radio", { name: rm("20"), exact: true }));
      await page.keyboard.press("Space");
      await expect(page.getByRole("radio", { name: rm("20"), exact: true })).toBeChecked();
      await tabTo(page, page.getByRole("button", { name: t.continue }));
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(`/${locale}/campaigns/milo-vaccines/donate/review?amount=20`);

      await tabTo(page, confirmButton(page, locale));
      await page.keyboard.press("Enter");
      const reference = await receiptReference(page, locale);
      await expect(row(page, t.reference)).toHaveText(reference);
      await expect(row(page, t.amount)).toHaveText(rm("20"));
      await expect(row(page, t.campaign)).toHaveText(t.milo);
      await expect(row(page, t.payment)).toHaveText(t.simulated);

      const discover = page.getByRole("main").getByRole("link", { name: t.discover });
      await tabTo(page, discover);
      await discover.evaluate((element) => element.scrollIntoView({ block: "center" }));
      await expect(discover).toBeFocused();
      await expect(discover).toBeInViewport();
      await proof(page, `k5-${locale === "en" ? width : `ms-${width}`}`, discover, "center");
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(`/${locale}`);

      expect(await page.evaluate(() => sessionStorage.getItem("b10-mouse"))).toBeNull();
      expect(await storedReceipts(page)).toHaveLength(1);
    });
  }
});

test.describe("axe: the receipt, the not-found receipt and the sponsor page", () => {
  const targets = [
    { name: "receipt after Confirm", h1: (locale: Locale) => text[locale].receiptTitle },
    { name: "not-found receipt", h1: (locale: Locale) => text[locale].notFound },
    { name: "sponsor page", h1: (locale: Locale) => text[locale].sponsorTitle },
  ];

  for (const mode of settingModes) {
    for (const locale of ["en", "ms"] as const) {
      for (const target of targets) {
        test(`/${locale} ${target.name} has no critical or serious axe issue in each theme (${mode.name})`, async ({ page }) => {
          await saveSettings(page, mode.storage);
          if (target.name === "receipt after Confirm") {
            await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=20`);
            await confirmButton(page, locale).click();
            await receiptReference(page, locale);
          } else if (target.name === "not-found receipt") {
            await page.goto(`/${locale}/campaigns/milo-vaccines/donate/receipt?ref=SIM-AAAA-AAAA`);
          } else {
            await page.goto(`/${locale}/campaigns/milo-vaccines/sponsor`);
          }
          await expect(page.getByRole("heading", { level: 1 })).toHaveText(target.h1(locale));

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
    }
  }
});
