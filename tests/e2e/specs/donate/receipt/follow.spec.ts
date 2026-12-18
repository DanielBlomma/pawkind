import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { referenceOf, storedReceipts } from "./helpers";

test("Follow this animal is a toggle, and the follow stays after a reload", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
  await page.getByRole("button", { name: "Confirm simulated donation" }).click();
  await referenceOf(page);
  const follow = page.getByRole("button", { name: "Follow this animal" });
  await expect(follow).toHaveAttribute("aria-pressed", "false");
  await follow.click();
  const following = page.getByRole("button", { name: "Following this animal" });
  const status = page.locator(".donate-follow").getByRole("status");
  await expect(following).toHaveAttribute("aria-pressed", "true");
  await expect(status).toHaveText("You follow Milo in this browser. Push the button again to stop.");
  expect(await page.evaluate(() => localStorage.getItem("pawkind-follows"))).toBe('["milo"]');

  await page.reload();
  await expect(following).toHaveAttribute("aria-pressed", "true");
  await expect(status).toContainText("You follow Milo");

  await following.click();
  await expect(follow).toHaveAttribute("aria-pressed", "false");
  await expect(status).toHaveText("");
  expect(await page.evaluate(() => localStorage.getItem("pawkind-follows"))).toBe("[]");
  expect(await storedReceipts(page)).toHaveLength(1);
});
