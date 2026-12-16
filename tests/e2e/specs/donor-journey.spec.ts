import { expect, test as base, type Locator, type Page } from "@playwright/test";

/**
 * The goal of the plan for B-7 to B-10: on a phone, a donor finds a demo campaign with the search and a filter,
 * sees where the money goes, makes one simulated donation and gets a simulated receipt. Only the keyboard is used.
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
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((element) => element === document.activeElement).catch(() => false)) return;
  }
  throw new Error(`Tab did not reach ${target}`);
}

const rm = (amount: string) => `RM ${amount}`;
const row = (page: Page, term: string) =>
  page.locator(".donate-summary > div").filter({ has: page.getByRole("term").getByText(term, { exact: true }) }).getByRole("definition");

test("at 390 CSS px a donor finds Milo with the search and a filter, donates RM 1,250 and gets one simulated receipt, with only the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/en");
  const count = page.getByRole("status").filter({ hasText: /campaigns? found/ });
  await expect(count).toHaveText("8 campaigns found");

  // Find: the search and the animal filter make the list smaller, and the live region gives the count.
  const search = page.getByRole("searchbox", { name: "Search campaigns" });
  await tabTo(page, search);
  await page.keyboard.type("paws haven");
  await expect(count).toHaveText("3 campaigns found");
  const animal = page.getByRole("combobox", { name: "Animal", exact: true });
  await tabTo(page, animal);
  await page.keyboard.type("Cat");
  await expect(animal).toHaveValue("cat");
  await expect(count).toHaveText("1 campaign found");
  const card = page.locator(".browse-list > li");
  await expect(card).toHaveCount(1);
  await expect(card).toContainText("Vaccines for Milo");
  await expect(card).toContainText("Demo");

  // Understand: the campaign page shows the target, the raised amount and the purpose as text.
  await tabTo(page, card.getByRole("link", { name: "Vaccines for Milo" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/en/campaigns/milo-vaccines");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Vaccines for Milo");
  const main = page.getByRole("main");
  await expect(main).toContainText("Target");
  await expect(main).toContainText("Raised");

  // Donate: another amount, typed with a comma between thousands.
  await tabTo(page, main.getByRole("link", { name: "Donate to Milo" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/en/campaigns/milo-vaccines/donate");
  await tabTo(page, page.getByRole("radio").first());
  await page.keyboard.press("Space");
  while (!(await page.getByRole("radio", { name: "Another amount" }).isChecked())) await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Tab");
  await page.keyboard.type("1,250");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/en/campaigns/milo-vaccines/donate/review?amount=1250");
  // The Amount row of the review page also has the "Change the amount" link in a second definition.
  await expect(row(page, "Amount").first()).toHaveText(rm("1,250"));
  await expect(row(page, "Campaign")).toHaveText("Vaccines for Milo");
  await expect(row(page, "Shelter")).toHaveText("Paws Haven KL");

  // Receipt: one confirmation gives one simulated receipt.
  await tabTo(page, page.getByRole("button", { name: "Confirm simulated donation" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/en\/campaigns\/milo-vaccines\/donate\/receipt\?ref=SIM-[^&]+$/);
  await expect(row(page, "Receipt reference")).toHaveText(/^SIM-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/);
  await expect(row(page, "Amount")).toHaveText(rm("1,250"));
  await expect(row(page, "Campaign")).toHaveText("Vaccines for Milo");
  await expect(row(page, "Payment")).toHaveText("Simulated");
  const receipts = await page.evaluate(() => Object.keys(JSON.parse(sessionStorage.getItem("pawkind-receipts") ?? "{}")));
  expect(receipts).toHaveLength(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
