import type { Locale } from "../i18n/routing";
import type { QueueCampaign } from "./moderation";

export type Text = (key: string) => string;
export type Part = "review" | "reported";

/** A demo campaign of a demo shelter, with its texts from ModerationDemo.{part} in the locale. */
export function demoCampaign(t: Text, locale: Locale, part: Part, extra: Partial<QueueCampaign>): QueueCampaign {
  const text = (key: string) => ({ [locale]: t(`${part}.${key}`) });
  return {
    id: `demo-${part}`,
    status: part === "review" ? "in_review" : "published",
    name: text("name"),
    shelter: { id: "paws-haven-kl", name: "Paws Haven KL" },
    animal: { name: "Comel", species: "cat" },
    cause: "medical",
    target: 1800,
    purpose: text("purpose"),
    verification: text("verification"),
    story: text("story"),
    evidence: [
      {
        uri: "demo/quote.pdf",
        content_type: "application/pdf",
        has_file: false,
        created_at: "2026-12-10T02:00:00Z",
      },
    ],
    reports: [],
    duplicates: [],
    ...extra,
  };
}
