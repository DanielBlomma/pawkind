import type { Queue, QueueCampaign } from "../../lib/moderation";
import { flagged } from "./flagged";

export { flagged };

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
  evidence: [{ uri: "javascript:alert(1)", content_type: "application/pdf", has_file: true, created_at: "2026-12-16T10:00:00Z" }],
  reports: [],
  duplicates: [
    { reason: "story", campaign: { id: "gebu-copy", name: text("<script>alert(1)</script> Copy"), status: "published", shelter: { id: "x", name: "Copy Shelter" } } },
    { reason: "photo", campaign: { id: "gebu-old", name: text("Old Gebu"), status: "rejected", shelter: { id: "y", name: "Old Shelter" } } },
  ],
};
export const note = "<b>bold</b> <img src=x onerror=alert(1)>";
const milo: QueueCampaign = {
  ...gebu,
  id: "milo-vaccines",
  status: "published",
  name: text("Vaccines for Milo"),
  evidence: [],
  reports: [{ reason: "photo_not_own", note, created_at: "2026-12-18T09:00:00Z" }],
  duplicates: [],
};
export const queue: Queue = { shelters: [shelter], campaigns: [gebu], reported: [milo], flagged_sessions: [flagged] };
export const emptyQueue: Queue = { shelters: [], campaigns: [], reported: [], flagged_sessions: [] };
