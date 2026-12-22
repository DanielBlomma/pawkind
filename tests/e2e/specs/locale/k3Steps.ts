import { expect, type Page } from "@playwright/test";

import { shelters } from "../../../../apps/web/lib/campaigns";
import { messages, structure, visibleText } from "./texts";

/** Opens the demo page in one locale and gives its structure and its text without the shared names. */
export async function readLocale(page: Page, locale: "en" | "ms", width: number) {
  const response = await page.goto(`/${locale}`);
  expect(response?.status()).toBe(200);
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
  await expect(page.getByRole("main").getByRole("status").last()).toBeVisible();

  const text = await visibleText(page);
  // The h1 of Discover is Browse.title; its <accent> tag is a span, not text.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(messages[locale].Browse.title.replace(/<\/?accent>/g, ""));
  // The language links (header and footer) show each language in its own name, and the shelter names are the same
  // in each language (for example "Island Animal Rescue"), so the checks below leave them out.
  let otherText = text.replaceAll(messages.en.Languages.en, "").replaceAll(messages.ms.Languages.ms, "");
  for (const shelter of shelters) otherText = otherText.replaceAll(shelter.name, "");
  const result = { structure: await structure(page), text: otherText };
  if (process.env.BEVIS_DIR) {
    await page.screenshot({ path: `${process.env.BEVIS_DIR}/k3-${locale}-${width}.png`, fullPage: true });
  }
  return result;
}
