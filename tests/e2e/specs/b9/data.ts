import { campaignViews } from "../../../../apps/web/lib/campaigns";
import { en } from "./en";
import { ms } from "./ms";

export { rm } from "./en";

export type Locale = "en" | "ms";

export const locales = ["en", "ms"] as const;
export const widths = [1280, 390] as const;
export const text = { en, ms } as const;
export const wcagTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

export const campaign = (id: string) => campaignViews.find((view) => view.campaign.id === id)!;
export const milo = campaign("milo-vaccines");
export const amountStep = (locale: Locale, id = "milo-vaccines") => `/${locale}/campaigns/${id}/donate`;
export const review = (locale: Locale, query: string, id = "milo-vaccines") => `/${locale}/campaigns/${id}/donate/review${query}`;
