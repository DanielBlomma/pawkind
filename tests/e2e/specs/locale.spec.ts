import { expect, test, type Page } from "@playwright/test";

import { shelters } from "../../../apps/web/lib/campaigns";
import { formatMoney } from "../../../apps/web/lib/money";
import en from "../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../apps/web/messages/ms.json" with { type: "json" };

type Messages = { [key: string]: string | Messages };
const messages = { en, ms } as const;

/** All texts of a message file by key, for example "Demo.title". */
function texts(file: Messages, prefix = ""): [string, string][] {
  return Object.entries(file).flatMap(([key, value]) =>
    typeof value === "string" ? [[`${prefix}${key}`, value] as [string, string]] : texts(value, `${prefix}${key}.`),
  );
}

/** The roles and the heading levels of the main content, without the text. */
function structure(page: Page) {
  return page.locator("main").evaluate((main) =>
    [...main.querySelectorAll("h1, h2, h3, ul, li, fieldset, input, select, button, [role=status], [role=alert]")].map(
      (element) => `${element.tagName.toLowerCase()}${element.getAttribute("type") ? `[${element.getAttribute("type")}]` : ""}`,
    ),
  );
}

// The visible text, with the no-break space of the money format as a normal space.
const visibleText = (page: Page) =>
  page.locator("body").evaluate((body) => (body as HTMLElement).innerText.replace(/ /g, " ").replace(/\s+/g, " "));
const normal = (text: string) => text.replace(/ /g, " ");

for (const width of [1280, 390]) {
  test.describe(`${width} CSS px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test("K3: /en and /ms show the same demo page with translated text and the correct html lang", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      page.on("pageerror", (error) => errors.push(error.message));

      const result: Record<string, { structure: string[]; text: string }> = {};
      for (const locale of ["en", "ms"] as const) {
        const response = await page.goto(`/${locale}`);
        expect(response?.status()).toBe(200);
        await expect(page.locator("html")).toHaveAttribute("lang", locale);
        await page.locator("main form").getByRole("button").last().click(); // Show the result status too.
        await expect(page.getByRole("main").getByRole("status").last()).toBeVisible();

        const text = await visibleText(page);
        // Each text of the demo page comes from the message file of the locale, with the RM amounts.
        for (const [key, value] of texts(messages[locale].Demo, "Demo.")) {
          const amount = key === "Demo.target" ? 500 : key === "Demo.raised" ? 120 : 20;
          expect(text, key).toContain(normal(value.replace("{amount}", formatMoney(amount, locale))));
        }
        // The Discover page starts with the campaign list, so its h1 is Browse.title.
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(messages[locale].Browse.title);
        // The language links show each language in its own name on each page, and the shelter names are the same
        // in each language (for example "Island Animal Rescue"), so the checks below leave them out.
        let otherText = text.replace(messages.en.Languages.en, "").replace(messages.ms.Languages.ms, "");
        for (const shelter of shelters) otherText = otherText.replaceAll(shelter.name, "");
        result[locale] = { structure: await structure(page), text: otherText };
        if (process.env.BEVIS_DIR) {
          await page.screenshot({ path: `${process.env.BEVIS_DIR}/k3-${locale}-${width}.png`, fullPage: true });
        }
      }

      expect(result.ms.structure).toEqual(result.en.structure);
      expect(result.en.structure.length).toBeGreaterThan(10);
      // No text of the other language shows, except the texts that are the same in both (for example "Demo").
      const ms = Object.fromEntries(texts(messages.ms));
      const enOnly = texts(messages.en).filter(([key, value]) => ms[key] !== value && !value.includes("{"));
      expect(enOnly.length).toBeGreaterThan(20);
      for (const [key, value] of enOnly) {
        expect(result.ms.text, key).not.toContain(normal(value));
      }
      const en = Object.fromEntries(texts(messages.en));
      for (const [key, value] of texts(messages.ms)) {
        if (en[key] === value || value.includes("{")) continue;
        expect(result.en.text, key).not.toContain(normal(value));
      }
      expect(errors).toEqual([]);
    });
  });
}

test("K3: an unknown locale does not crash the app", async ({ page }) => {
  for (const path of ["/xx", "/xx/help", "/en-US"]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
    await expect(page.getByRole("heading").first()).toBeVisible();
  }
});
