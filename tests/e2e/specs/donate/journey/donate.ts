import { expect, type Page } from "@playwright/test";

import { rm, row, tabTo } from "./steps";

const pay = { duitnow_qr: "I have paid (simulated)", card: "Confirm simulated donation" } as const;

/** On the campaign page of Milo, the donor types RM 1,250 with a comma, checks it and pays, with only the keyboard. */
export async function donate1250(page: Page, method: keyof typeof pay) {
  await tabTo(page, page.getByRole("main").getByRole("link", { name: "Donate to Milo" }));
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
  if (method === "card") {
    // The checked radio of the group gets the focus, and an arrow key selects the next radio.
    await tabTo(page, page.getByRole("radio", { name: "DuitNow QR", checked: true }));
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("radio", { name: "Simulated card" })).toBeChecked();
  } else await expect(page.getByRole("img", { name: /^Demo QR code for RM\s1,250 to Vaccines for Milo\./ })).toBeVisible();
  await tabTo(page, page.getByRole("button", { name: pay[method] }));
  await page.keyboard.press("Enter");
}
