import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { tabTo } from "../receipt/helpers";
import { accountForm } from "./account";
import { donate, newEmail, password, texts } from "./donor";

for (const width of [1280, 390]) {
  test(`${width}: the keyboard alone makes the account on the receipt and reaches each control of My animals`, async ({ page }) => {
    const t = texts.en;
    await page.setViewportSize({ width, height: 900 });
    await donate(page);
    const form = accountForm(page);
    await expect(form.submit).toBeEnabled();
    await tabTo(page, form.email);
    await page.keyboard.type(newEmail());
    await page.keyboard.press("Tab");
    await expect(form.password).toBeFocused();
    await page.keyboard.type(password);
    await page.keyboard.press("Tab");
    await expect(form.submit).toBeFocused();
    await page.keyboard.press("Enter");
    // The focus goes to the result, so the next Tab reaches its link.
    await expect(page.locator(".donor-done")).toBeFocused();
    await page.keyboard.press("Tab");
    const link = form.part.getByRole("link", { name: t.Donor.myAnimalsLink });
    await expect(link).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/en/my-animals");

    const main = page.getByRole("main");
    for (const control of [
      page.getByRole("navigation").getByRole("link", { name: t.Nav.myAnimals }),
      main.getByRole("button", { name: t.Shelter.logOut }),
      main.getByRole("link", { name: "Vaccines for Milo" }).first(),
      main.getByRole("link", { name: "Vaccines for Milo" }).last(),
    ]) {
      await tabTo(page, control);
    }
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/en/campaigns/milo-vaccines");
  });
}
