import { randomUUID } from "node:crypto";

import { expect, type Page } from "@playwright/test";

import { test } from "../../consoleErrors";
import { accountForm } from "../b119/account";
import { donate, newEmail, password, texts } from "../b119/donor";
import { tabTo } from "../receipt/helpers";
import { noAxeIssue } from "./axe";
import { claimTokenOf } from "./claim";

// B-119 K2 and K5: the account is made, but the receipt is not in it. Try again (keyboard) puts it in, once.
const t = texts.en.Donor;
const setToken = (page: Page, ref: string, token: string) =>
  page.evaluate(([r, v]) => {
    const all = JSON.parse(sessionStorage.getItem("pawkind-receipts") ?? "{}");
    all[r].claimToken = v;
    sessionStorage.setItem("pawkind-receipts", JSON.stringify(all));
  }, [ref, token]);

test("a failed claim shows Try again, also after a reload, and Try again puts the receipt into the account", async ({ page }) => {
  const reference = await donate(page);
  const token = await claimTokenOf(page, reference);
  await setToken(page, reference, randomUUID());
  await page.reload();
  const form = accountForm(page);
  await expect(form.submit).toBeEnabled();
  await form.email.fill(newEmail());
  await form.password.fill(password);
  await form.submit.click();
  await expect(form.part).toContainText(t.claimFailed);
  await page.goto("/en/my-animals");
  await expect(page.getByRole("main")).toContainText(t.empty);

  await page.goBack();
  await setToken(page, reference, token);
  await page.reload();
  const retry = form.part.getByRole("button", { name: t.retry });
  await expect(retry).toBeEnabled();
  await noAxeIssue(page, "receipt with Try again");
  await tabTo(page, retry);
  await page.keyboard.press("Enter");
  await expect(form.part.getByRole("status")).toHaveText(t.done);
  await page.goto("/en/my-animals");
  await expect(page.locator("#donor-donations + ul > li")).toHaveCount(1);
});
