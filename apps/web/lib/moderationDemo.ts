import type { Locale } from "../i18n/routing";
import type { Queue } from "./moderation";
import { demoCampaign, type Text } from "./moderationDemoCampaign";

/**
 * The four fixed items of the demo queue without login (#3112): a new shelter, a campaign in review, a reported
 * campaign and a flagged session. t reads ModerationDemo of the locale. All items are invented demo data.
 */
export function demoQueue(t: Text, locale: Locale): Queue {
  const shelter = {
    id: "demo-shelter",
    name: t("newShelter"),
    email: "hello@example.org",
    signed_up_at: "2026-12-20T01:30:00Z",
  };
  const report = {
    reason: "photo_not_own" as const,
    note: t("reportNote"),
    created_at: "2026-12-21T03:00:00Z",
  };
  const reported = demoCampaign(t, locale, "reported", {
    shelter: { id: "selangor-stray-care", name: "Selangor Stray Care" },
    animal: { name: "Lucky", species: "dog" },
    cause: "food",
    target: 900,
    reports: [report],
  });
  const session = {
    session: "demo-7f3a",
    first_at: "2026-12-21T06:00:00Z",
    last_at: "2026-12-21T06:00:40Z",
    events: 180,
    score: 0.97,
    reason: { [locale]: t("flaggedReason") },
  };
  return {
    shelters: [shelter],
    campaigns: [demoCampaign(t, locale, "review", {})],
    reported: [reported],
    flagged_sessions: [session],
  };
}
