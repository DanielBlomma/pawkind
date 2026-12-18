import { expect, type Locator, type Page } from "@playwright/test";

export { receiptRef as referenceOf } from "../steps";

// The no-break space of formatMoney ("RM 50").
export const rm = (amount: string) => `RM ${amount}`;

/** Presses Tab until the target has the focus. */
export async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error(`Tab did not reach ${target}`);
}

/** The receipts in the sessionStorage of the tab. */
export async function storedReceipts(page: Page) {
  return page.evaluate(() => Object.values(JSON.parse(sessionStorage.getItem("pawkind-receipts") ?? "{}")));
}

/** Today in the time zone of the browser, as the receipt shows it. */
export async function today(page: Page, locale: "en" | "ms") {
  return page.evaluate((tag) => new Intl.DateTimeFormat(tag, { dateStyle: "long" }).format(new Date()), `${locale}-MY`);
}

/** The en receipt of a donation to Milo. */
export async function expectMiloReceipt(page: Page, reference: string, amount: string) {
  await expect(page).toHaveTitle("Simulated receipt – PawKind demo");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Thank you for your donation");
  await expect(page.locator(".donate-notice")).toContainText("Simulated");
  const summary = page.locator(".donate-summary");
  await expect(summary).toContainText(`Receipt reference${reference}`);
  await expect(summary).toContainText(`Amount${rm(amount)}`);
  await expect(summary).toContainText("CampaignVaccines for Milo");
  await expect(summary).toContainText("ShelterPaws Haven KL");
  await expect(summary).toContainText(`Date${await today(page, "en")}`);
  await expect(summary).toContainText("PaymentSimulated");
  await expect(page.getByText("No real money moved, and this is not a tax receipt.")).toBeVisible();
}
