/** One entry of the audit history of a shelter or a campaign (B-26). The time is an ISO string. */
export type HistoryEntry = { action: string; moderator: string | null; created_at: string; reason: string | null };
