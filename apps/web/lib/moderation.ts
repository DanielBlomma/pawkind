import type { Locale } from "../i18n/routing";
import { formatDate, malaysiaDate } from "./date";
import type { Duplicate } from "./duplicate";
import type { FlaggedSession } from "./flagged";
import type { Translated } from "./translationState";

/** The review queue of GET /moderation/queue (B-26). Each list is oldest first. Times are ISO strings. */
export type LocalText = Record<string, string> | null;
export type ReportReason = "duplicate" | "photo_not_own" | "wrong_facts" | "other";
export type QueueShelter = { id: string; name: string; email: string | null; signed_up_at: string };
export type Evidence = { uri: string; content_type: string; has_file: boolean; created_at: string };
/** The text of a report is untrusted (#2135): show it only as plain text. */
export type Report = { reason: ReportReason; note: string | null; created_at: string };
export type QueueCampaign = Translated & {
  id: string;
  status: string;
  name: Record<string, string>;
  shelter: { id: string; name: string };
  animal: { name: string; species: string };
  cause: string | null;
  target: number | null;
  purpose: LocalText;
  verification: LocalText;
  story: LocalText;
  evidence: Evidence[];
  reports: Report[];
  duplicates: Duplicate[];
};
export type Queue = {
  shelters: QueueShelter[];
  campaigns: QueueCampaign[];
  reported: QueueCampaign[];
  flagged_sessions: FlaggedSession[];
};

export type Kind = "shelter" | "campaign";
export type Action = "approve" | "reject";

/** The text in the locale, else in English, else the first text. Empty when there is no text. */
export function localText(text: LocalText, locale: Locale): string {
  if (!text) return "";
  return text[locale] ?? text.en ?? Object.values(text)[0] ?? "";
}

/** The day of an ISO time in Malaysia (UTC+8), the same rule as the B-32 history, formatted with formatDate (#2247). */
export function dayOf(time: string, locale: Locale): string {
  return formatDate(malaysiaDate(new Date(time)), locale);
}
