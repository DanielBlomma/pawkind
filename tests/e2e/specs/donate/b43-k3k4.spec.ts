import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { receiptRef } from "./steps";

test("B-43 K3 and K4: from Confirm to Share, the page makes no request to another host and loads no social network script", async ({ page }) => {
  const hosts = new Set<string>();
  page.on("request", (request) => hosts.add(new URL(request.url()).host));
  await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
  await page.getByRole("button", { name: "Confirm simulated donation" }).click();
  const reference = await receiptRef(page);
  const shareLinks = page.locator(".donate-share").getByRole("link");
  await expect(shareLinks).toHaveCount(3);
  await page.waitForLoadState("networkidle");
  expect([...hosts]).toEqual([new URL(page.url()).host]);
  const external = await page.locator("script[src], img[src], iframe[src], link[href]").evaluateAll((elements) =>
    elements.map((e) => e.getAttribute("src") ?? e.getAttribute("href")!).filter((src) => /^(https?:)?\/\//.test(src)),
  );
  expect(external).toEqual([]);
  for (const href of await shareLinks.evaluateAll((all) => all.map((a) => a.getAttribute("href")!))) {
    expect(decodeURIComponent(href)).not.toMatch(/RM/);
    expect(decodeURIComponent(href)).not.toContain(reference);
  }
});
