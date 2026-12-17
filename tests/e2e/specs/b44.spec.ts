import { expect, test } from "@playwright/test";

import en from "../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../apps/web/messages/ms.json" with { type: "json" };

/** B-44: the server HTML of an unknown campaign has the lang and the not-found text of the locale, without JavaScript. */

const messages = { en, ms } as const;

const unknownIds = [
  "unknown",
  // A link copied with the full stop of a sentence.
  "milo-vaccines.",
  "MILO-VACCINES",
  encodeURIComponent("milo/vaccines"),
  encodeURIComponent("kucing-✓-ü"),
  "x".repeat(3000),
  // B-47: a bad percent encoding gave HTTP 500.
  "%ZZ",
  "a%ZZb",
  "%E0%A4%A",
];

test.use({ javaScriptEnabled: false });

for (const locale of ["en", "ms"] as const) {
  const t = messages[locale];
  for (const suffix of ["", "/donate"]) {
    for (const id of unknownIds) {
      const path = `/${locale}/campaigns/${id}${suffix}`;
      const name = `/${locale}/campaigns/${id.slice(0, 40)}${suffix}`;
      test(`${name} gives a 404 page in ${locale} without JavaScript`, async ({
        page,
      }) => {
        const response = await page.goto(path);
        expect(response?.status()).toBe(404);
        await expect(page.locator("html")).toHaveAttribute("lang", locale);
        await expect(page).toHaveTitle(
          `${t.Campaign.notFoundTitle} – ${t.Metadata.title}`,
        );
        const main = page.getByRole("main");
        await expect(main.getByRole("heading", { level: 1 })).toHaveText(
          t.Campaign.notFoundTitle,
        );
        await expect(
          main.getByText(t.Campaign.notFoundText, { exact: true }),
        ).toBeVisible();
        await expect(
          main.getByRole("link", { name: t.Campaign.notFoundLink }),
        ).toHaveAttribute("href", `/${locale}`);
      });
    }
  }
}
