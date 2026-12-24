import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { openKit, posts } from "./kit";

const networks = ["facebook", "instagram", "tiktok"];
const social = /facebook|instagram|tiktok|fbcdn|connect\.facebook|tiktokcdn/i;

// K4: each link opens the campaign page with its source tag, the same as without the tag, and with no social script.
test("each post link opens the campaign page with its source tag, and the page loads only the app", async ({ page, baseURL }) => {
  await openKit(page, "en");
  const links = await posts(page).locator(".share-kit-text a").evaluateAll((all) => all.map((a) => (a as HTMLAnchorElement).href));
  const locales = ["en", "en", "en", "ms", "ms", "ms"];
  expect(links).toEqual(locales.map((locale, i) => `${baseURL}/${locale}/campaigns/milo-vaccines?src=${networks[i % 3]}`));
  const hosts = new Set<string>();
  page.on("request", (request) => void hosts.add(new URL(request.url()).host));
  await posts(page).first().locator(".share-kit-text a").click();
  await expect(page).toHaveURL(links[0]);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  for (const locale of ["en", "ms"]) {
    await page.goto(`/${locale}/campaigns/milo-vaccines`);
    const plain = await page.getByRole("main").innerText();
    for (const network of networks) {
      await page.goto(`/${locale}/campaigns/milo-vaccines?src=${network}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(await page.getByRole("main").innerText()).toBe(plain);
      const scripts = await page.locator("script[src]").evaluateAll((all) => all.map((s) => (s as HTMLScriptElement).src));
      expect(scripts.filter((src) => social.test(src))).toEqual([]);
    }
  }
  expect([...hosts]).toEqual([new URL(baseURL!).host]);
});
