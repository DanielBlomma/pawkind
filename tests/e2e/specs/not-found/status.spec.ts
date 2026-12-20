import { expect, test } from "@playwright/test";

import { cases } from "./cases";
import { messages } from "./messages";

for (const { path, url, locale } of cases) {
  test(`${path} gives a 404 page with html lang ${locale} and text in ${locale}`, async ({ page, request }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    expect(new URL(page.url()).pathname).toBe(url);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(messages[locale].NotFound.title);
    await expect(page.getByRole("main")).toContainText(messages[locale].NotFound.text);
    await expect(page).toHaveTitle(`${messages[locale].NotFound.title} – ${messages[locale].Metadata.title}`);

    // The server HTML has the lang too, so it does not need JavaScript.
    const html = await (await request.get(path)).text();
    expect(html).toMatch(new RegExp(`^<!DOCTYPE html><html lang="${locale}"`));
  });
}
