import en from "../../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../../apps/web/messages/ms.json" with { type: "json" };

/** The texts of the sponsor flow in each locale, from the message files. */
export const texts = { en: en.Sponsors, ms: ms.Sponsors };
export const locales = ["en", "ms"] as const;
export const uuid = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

/** A new amount from RM 100.01 to RM 49,999.99 for each test, so the test can find its own records. */
export const newAmount = () => (10_001 + Math.floor(Math.random() * 4_989_998)) / 100;
