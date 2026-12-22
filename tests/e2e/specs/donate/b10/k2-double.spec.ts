import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { recordsOfKey } from "../db";
import { sentKey } from "./api";
import { confirmButton, receiptReference, row, storedReceipts } from "./helpers";

// K2: a double click or a reload of the confirm step does not make a second receipt or a second record.
const card = "Confirm simulated donation";

for (const method of ["duitnow_qr", "card"]) test(`a double click on the pay button (${method}) makes one receipt`, async ({ page }) => {
  const posts: string[] = [];
  page.on("request", (r) => void (r.method() === "POST" && posts.push(r.url())));
  await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
  if (method === "card") await page.getByRole("radio", { name: "Simulated card" }).check();
  const button = method === "card" ? page.getByRole("button", { name: card }) : confirmButton(page, "en");
  const key = await sentKey(page, () => button.dblclick());
  const reference = await receiptReference(page, "en");
  await expect(row(page, "Receipt reference")).toHaveText(reference);
  expect(await storedReceipts(page)).toEqual([expect.objectContaining({ reference })]);
  expect(posts).toHaveLength(1);
  expect(recordsOfKey(key)).toEqual([expect.objectContaining({ reference, method })]);
});

test("a reload of the review page before Confirm makes no receipt", async ({ page }) => {
  const posts: string[] = [];
  page.on("request", (r) => void (r.method() === "POST" && posts.push(r.url())));
  await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
  await expect(confirmButton(page, "en")).toBeVisible();
  await page.reload();
  await expect(confirmButton(page, "en")).toBeVisible();
  expect(await storedReceipts(page)).toHaveLength(0);
  expect(posts).toEqual([]);
});
