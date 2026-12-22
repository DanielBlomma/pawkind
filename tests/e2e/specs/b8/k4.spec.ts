import { expect } from "@playwright/test";

import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { locales } from "./steps";
import { unknownIds } from "./unknownIds";

test.use({ document404: true });

// K4: an unknown campaign id shows a clear not-found page with a link to the browse page.
for (const locale of locales) {
  for (const { name, id } of unknownIds) {
    for (const suffix of ["", "/donate"]) {
      test(`K4 /${locale}/campaigns/{id}${suffix} with ${name} shows the not-found page in ${locale}`, async ({ page }) => {
        const t = messages(locale);
        let dialog = false;
        page.on("dialog", async (opened) => {
          dialog = true;
          await opened.dismiss();
        });
        const response = await page.goto(`/${locale}/campaigns/${id}${suffix}`);
        expect(response?.status()).toBe(404);
        await expect(page.locator("html")).toHaveAttribute("lang", locale);
        await expect(page).toHaveTitle(`${t.Campaign.notFoundTitle} – ${t.Metadata.title}`);
        const main = page.getByRole("main");
        await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.Campaign.notFoundTitle);
        await expect(main.getByText(t.Campaign.notFoundText, { exact: true })).toBeVisible();
        expect(dialog).toBe(false);

        await main.getByRole("link", { name: t.Campaign.notFoundLink }).click();
        await expect(page).toHaveURL(`/${locale}`);
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.Browse.title.replace(/<\/?accent>/g, ""));
      });
    }
  }
}
