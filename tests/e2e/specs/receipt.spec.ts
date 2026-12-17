import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import { saveSettings, settingModes } from "./pages";

// The no-break space of formatMoney ("RM 50").
const rm = (amount: string) => `RM ${amount}`;
const receiptUrl = /\/campaigns\/milo-vaccines\/donate\/receipt\?ref=(SIM-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4})$/;

/** Presses Tab until the target has the focus. Only the keyboard moves the focus. */
async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error(`Tab did not reach ${target}`);
}

/** The receipts in the sessionStorage of the tab. */
async function storedReceipts(page: Page) {
  return page.evaluate(() => Object.values(JSON.parse(sessionStorage.getItem("pawkind-receipts") ?? "{}")));
}

/** Today in the time zone of the browser, as the receipt shows it. */
async function today(page: Page, locale: "en" | "ms") {
  return page.evaluate((tag) => new Intl.DateTimeFormat(tag, { dateStyle: "long" }).format(new Date()), `${locale}-MY`);
}

async function referenceOf(page: Page) {
  await expect(page).toHaveURL(receiptUrl);
  return receiptUrl.exec(page.url())![1];
}

test("a keyboard user goes from Discover to the receipt, and leaves without Follow or Sponsor", async ({ page }) => {
  await page.goto("/en");
  await tabTo(page, page.getByRole("link", { name: "Vaccines for Milo" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/en/campaigns/milo-vaccines");

  await tabTo(page, page.getByRole("link", { name: "Donate to Milo" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/en/campaigns/milo-vaccines/donate");

  // Tab goes into the radio group at the first amount. Space selects it, and an arrow key selects the next amount.
  await tabTo(page, page.getByRole("radio", { name: rm("20") }));
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: rm("50") })).toBeChecked();
  await tabTo(page, page.getByRole("button", { name: "Continue to check" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/en/campaigns/milo-vaccines/donate/review?amount=50");

  await tabTo(page, page.getByRole("button", { name: "Confirm simulated donation" }));
  await page.keyboard.press("Enter");
  const reference = await referenceOf(page);
  await expect(page).toHaveTitle("Simulated receipt – PawKind demo");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Thank you for your donation");
  await expect(page.locator(".donate-notice")).toContainText("Simulated");
  const summary = page.locator(".donate-summary");
  await expect(summary).toContainText(`Receipt reference${reference}`);
  await expect(summary).toContainText(`Amount${rm("50")}`);
  await expect(summary).toContainText("CampaignVaccines for Milo");
  await expect(summary).toContainText("ShelterPaws Haven KL");
  await expect(summary).toContainText(`Date${await today(page, "en")}`);
  await expect(summary).toContainText("PaymentSimulated");
  await expect(page.getByText("No real money moved, and this is not a tax receipt.")).toBeVisible();
  expect(await storedReceipts(page)).toEqual([expect.objectContaining({ reference, campaignId: "milo-vaccines", amount: 50 })]);

  await tabTo(page, page.getByRole("link", { name: "Back to Discover" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/en");
  expect(await page.evaluate(() => localStorage.getItem("pawkind-follows"))).toBeNull();
});

test("a double click on Confirm makes one receipt", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
  await page.getByRole("button", { name: "Confirm simulated donation" }).dblclick();
  const reference = await referenceOf(page);
  await expect(page.locator(".donate-summary")).toContainText(reference);
  expect(await storedReceipts(page)).toHaveLength(1);
});

test("Enter two times on Confirm makes one receipt", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
  await page.getByRole("button", { name: "Confirm simulated donation" }).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await referenceOf(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Thank you for your donation");
  expect(await storedReceipts(page)).toHaveLength(1);
});

test("a reload of the review page before the receipt opens, then Confirm again, makes no second receipt", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
  // The first confirmation never gets the receipt page, as on a slow network.
  let delay = true;
  await page.route(/\/donate\/receipt\?/, async (route) => {
    if (!delay) return route.continue();
    await new Promise(() => {});
  });
  await page.getByRole("button", { name: "Confirm simulated donation" }).click();
  await expect(page).toHaveURL(/\/donate\/review\?amount=20&ref=SIM-/);
  const reference = new URL(page.url()).searchParams.get("ref");
  expect(await storedReceipts(page)).toHaveLength(1);

  delay = false;
  await page.reload();
  await page.getByRole("button", { name: "Confirm simulated donation" }).click();
  expect(await referenceOf(page)).toBe(reference);
  await expect(page.locator(".donate-summary")).toContainText(reference!);
  expect(await storedReceipts(page)).toHaveLength(1);
});

test("a new donation from the amount step gets a new reference", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
  await page.getByRole("button", { name: "Confirm simulated donation" }).click();
  const first = await referenceOf(page);
  await page.goto("/en/campaigns/milo-vaccines/donate");
  await page.getByRole("radio", { name: rm("20") }).check();
  await page.getByRole("button", { name: "Continue to check" }).click();
  await page.getByRole("button", { name: "Confirm simulated donation" }).click();
  expect(await referenceOf(page)).not.toBe(first);
  expect(await storedReceipts(page)).toHaveLength(2);
});

test("a reload of the receipt, Back and Forward make no second receipt", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines/donate");
  await page.getByRole("radio", { name: rm("20") }).check();
  await page.getByRole("button", { name: "Continue to check" }).click();
  await page.getByRole("button", { name: "Confirm simulated donation" }).click();
  const reference = await referenceOf(page);

  await page.reload();
  await expect(page.locator(".donate-summary")).toContainText(reference);
  expect(await storedReceipts(page)).toHaveLength(1);

  // The receipt replaced the review page in the history, so Back goes to the amount step, not to Confirm.
  await page.goBack();
  await expect(page).toHaveURL("/en/campaigns/milo-vaccines/donate?amount=20");
  await expect(page.getByRole("radio", { name: rm("20") })).toBeChecked();

  await page.goForward();
  await expect(page.locator(".donate-summary")).toContainText(reference);
  expect(await storedReceipts(page)).toHaveLength(1);
});

test("in ms, the receipt shows Simulasi as text, and a language change keeps the receipt", async ({ page }) => {
  await page.goto("/ms/campaigns/milo-vaccines/donate/review?amount=20");
  await page.getByRole("button", { name: "Sahkan derma simulasi" }).click();
  const reference = await referenceOf(page);
  await expect(page).toHaveTitle("Resit simulasi – Demo PawKind");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Terima kasih atas derma anda");
  await expect(page.locator(".donate-notice")).toContainText("Simulasi");
  const summary = page.locator(".donate-summary");
  await expect(summary).toContainText("PembayaranSimulasi");
  await expect(summary).toContainText(`Tarikh${await today(page, "ms")}`);
  await expect(summary).toContainText("KempenVaksin untuk Milo");

  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(`/en/campaigns/milo-vaccines/donate/receipt?ref=${reference}`);
  await expect(summary).toContainText("PaymentSimulated");
  await expect(summary).toContainText(reference);
  expect(await storedReceipts(page)).toHaveLength(1);
});

test("Follow this animal is a toggle, and the follow stays after a reload", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
  await page.getByRole("button", { name: "Confirm simulated donation" }).click();
  await referenceOf(page);
  const follow = page.getByRole("button", { name: "Follow this animal" });
  await expect(follow).toHaveAttribute("aria-pressed", "false");
  await follow.click();
  const following = page.getByRole("button", { name: "Following this animal" });
  await expect(following).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".donate-follow").getByRole("status")).toHaveText("You follow Milo in this browser. Push the button again to stop.");
  expect(await page.evaluate(() => localStorage.getItem("pawkind-follows"))).toBe('["milo"]');

  await page.reload();
  await expect(following).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".donate-follow").getByRole("status")).toContainText("You follow Milo");

  await following.click();
  await expect(follow).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".donate-follow").getByRole("status")).toHaveText("");
  expect(await page.evaluate(() => localStorage.getItem("pawkind-follows"))).toBe("[]");
  expect(await storedReceipts(page)).toHaveLength(1);
});

test("a keyboard user opens the sponsor page from the receipt and goes back to the campaign", async ({ page }) => {
  await page.goto("/ms/campaigns/milo-vaccines/donate/review?amount=20");
  await tabTo(page, page.getByRole("button", { name: "Sahkan derma simulasi" }));
  await page.keyboard.press("Enter");
  await referenceOf(page);

  await tabTo(page, page.getByRole("main").getByRole("link", { name: "Taja", exact: true }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/ms/campaigns/milo-vaccines/sponsor");
  await expect(page).toHaveTitle("Taja Milo – Demo PawKind");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Taja Milo");
  await expect(page.getByText("Tajaan bulanan akan datang dalam versi demo yang akan datang. Halaman ini tidak mengambil wang.")).toBeVisible();
  await expect(page.locator("main").locator("form, input, select, textarea, button")).toHaveCount(0);

  await tabTo(page, page.getByRole("link", { name: "Kembali ke kempen" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/ms/campaigns/milo-vaccines");
});

test("/en/campaigns/no-such-campaign/sponsor gives 404", async ({ page }) => {
  const response = await page.goto("/en/campaigns/no-such-campaign/sponsor");
  expect(response?.status()).toBe(404);
});

test("an unknown reference says that the receipt is not found and makes no receipt", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines/donate/receipt?ref=SIM-NONE-NONE");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("We cannot find this receipt");
  await expect(page.getByRole("link", { name: "Back to the campaign" })).toHaveAttribute("href", "/en/campaigns/milo-vaccines");
  expect(await storedReceipts(page)).toHaveLength(0);
});

test("/en/campaigns/no-such-campaign/donate/receipt gives 404", async ({ page }) => {
  const response = await page.goto("/en/campaigns/no-such-campaign/donate/receipt?ref=SIM-NONE-NONE");
  expect(response?.status()).toBe(404);
});

test.describe("at 320 CSS px", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  for (const locale of ["en", "ms"] as const) {
    test(`/${locale} the Confirm button and each link and button of the receipt are 44x44 CSS px or more`, async ({ page }) => {
      await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=20`);
      const confirm = page.locator("main button");
      await expect(confirm).toHaveCount(1);
      const confirmBox = await confirm.boundingBox();
      await confirm.click();
      await referenceOf(page);
      // Follow this animal, Sponsor, Copy link, the WhatsApp, Facebook and X links, and Back to Discover.
      const links = page.locator("main a, main button");
      await expect(links).toHaveCount(7);
      expect(confirmBox?.width).toBeGreaterThanOrEqual(44);
      expect(confirmBox?.height).toBeGreaterThanOrEqual(44);
      for (const link of await links.all()) {
        const box = await link.boundingBox();
        const name = await link.evaluate((element) => element.outerHTML.slice(0, 80));
        expect(box?.width, name).toBeGreaterThanOrEqual(44);
        expect(box?.height, name).toBeGreaterThanOrEqual(44);
      }
    });
  }
});

// pages.ts checks a stored receipt. This checks a receipt that the flow made, with Follow pressed, in each theme and setting mode.
for (const mode of settingModes) {
  for (const locale of ["en", "ms"] as const) {
    test(`/${locale} receipt after Confirm has no critical or serious axe issue in each theme (${mode.name})`, async ({ page }) => {
      await saveSettings(page, mode.storage);
      await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=20`);
      await page.locator("main button").click();
      await referenceOf(page);
      await expect(page.locator(".donate-summary")).toBeVisible();
      // pages.ts checks the Follow button not pressed. This checks it pressed, with its status text.
      await page.locator(".donate-follow button").click();
      await expect(page.locator(".donate-follow button")).toHaveAttribute("aria-pressed", "true");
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
