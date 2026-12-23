import { expect, type Browser } from "@playwright/test";

/** A visitor with no login opens the public page: the text (or the photo with this name) shows or does not show. */
export async function visitorSees(browser: Browser, shelter: string, text: string, shown: boolean) {
  const page = await browser.newPage();
  await page.goto(`/en/shelter/${shelter}`);
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toBeVisible();
  const found = main.getByText(text, { exact: true }).or(main.getByRole("img", { name: text, exact: true }));
  if (!shown) await expect(found).toHaveCount(0);
  else {
    await expect(found.first()).toBeVisible();
    if (text.startsWith("Photo of ")) {
      await expect.poll(() => found.first().evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    }
  }
  await page.close();
}
