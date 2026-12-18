import type { Page } from "@playwright/test";

import en from "../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../apps/web/messages/ms.json" with { type: "json" };
import { fill } from "./b12-new-helpers";

const messages = { en, ms };
export const locales = ["en", "ms"] as const;

/** The texts and the locators of the new campaign page in one locale. */
export function newCampaign(page: Page, locale: (typeof locales)[number]) {
  const text = messages[locale];
  const t = text.NewCampaign;
  const main = page.getByRole("main");
  const step = (number: number) => fill(t.stepCount, { step: String(number) });
  return { page, locale, text, t, main, heading: main.getByRole("heading", { level: 1 }), step };
}

export type NewCampaign = ReturnType<typeof newCampaign>;
