import { expect } from "@playwright/test";

import { test } from "../consoleErrors";

test("each main navigation link opens its page and marks it as current", async ({ page }) => {
  await page.goto("/en/help");
  const nav = page.getByRole("navigation", { name: "Main" });
  for (const [name, path] of [
    ["For shelters", "/en/shelters"],
    ["For sponsors", "/en/sponsors"],
    ["Discover", "/en"],
  ] as const) {
    await nav.getByRole("link", { name }).click();
    await expect(page).toHaveURL(path);
    await expect(nav.getByRole("link", { name })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page).toHaveTitle(`${name} – PawKind demo`);
  }
});

test("the footer links open Help and Settings, and the header has no Help, Settings or Theme", async ({ page }) => {
  await page.goto("/en");
  const banner = page.getByRole("banner");
  for (const name of ["Help", "Settings"]) {
    await expect(banner.getByRole("link", { name })).toHaveCount(0);
    await page.getByRole("navigation", { name: "Footer" }).getByRole("link", { name }).click();
    await expect(page).toHaveTitle(`${name} – PawKind demo`);
    await expect(banner.getByRole("combobox")).toHaveCount(0);
  }
});

test("How it works opens its chapter of Discover, and Donate opens the campaign list", async ({ page }) => {
  await page.goto("/ms/help");
  await page.getByRole("navigation", { name: "Utama" }).getByRole("link", { name: "Cara ia berfungsi" }).click();
  await expect(page).toHaveURL("/ms#how");
  await expect(page.locator("#how h2")).toBeInViewport();
  await page.getByRole("banner").getByRole("link", { name: "Derma" }).click();
  await expect(page).toHaveURL("/ms#campaigns");
  await expect(page.locator("#campaigns h2").first()).toBeInViewport();
});
