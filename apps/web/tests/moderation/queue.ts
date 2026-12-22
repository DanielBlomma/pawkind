import type { Queue, QueueCampaign } from "../../lib/moderation";

/** Queue data of the API for the tests. The note of the report has HTML, which must show as plain text (#2135). */
export const shelter = { id: "happy-tails-1a2b3c", name: "Happy Tails", email: "new@happy.example", signed_up_at: "2026-12-17T08:00:00Z" };
const text = (en: string) => ({ en, ms: `${en} (ms)` });
const gebu: QueueCampaign = {
  id: "gebu-dental-care",
  status: "in_review",
  name: text("Dental care for Gebu"),
  shelter: { id: "paws-haven-kl", name: "Paws Haven KL" },
  animal: { name: "Gebu", species: "dog" },
  cause: "medical",
  target: 600,
  purpose: text("Pays for a dental check."),
  verification: text("A written cost estimate"),
  story: null,
  evidence: [{ uri: "javascript:alert(1)", content_type: "application/pdf", created_at: "2026-12-16T10:00:00Z" }],
  reports: [],
};
export const note = "<b>bold</b> <img src=x onerror=alert(1)>";
const milo: QueueCampaign = {
  ...gebu,
  id: "milo-vaccines",
  status: "published",
  name: text("Vaccines for Milo"),
  evidence: [],
  reports: [{ reason: "photo_not_own", note, created_at: "2026-12-18T09:00:00Z" }],
};
/** A flagged session of the bot model (B-72). 02:05 UTC is 10:05 in Malaysia. The reason has HTML (#2135). */
export const flagged = {
  session: "1a2b3c4d",
  first_at: "2026-12-19T02:05:00Z",
  last_at: "2026-12-19T02:07:30Z",
  events: 42,
  score: 0.97,
  reason: { en: "Many events per minute <b>x</b>", ms: "Banyak peristiwa seminit <b>x</b>" },
};
export const queue: Queue = { shelters: [shelter], campaigns: [gebu], reported: [milo], flagged_sessions: [flagged] };
export const emptyQueue: Queue = { shelters: [], campaigns: [], reported: [], flagged_sessions: [] };
