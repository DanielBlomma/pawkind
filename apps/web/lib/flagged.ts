/**
 * A session that the bot model flags (B-72), from flagged_sessions of GET /moderation/queue. Times are ISO strings.
 * The reason is plain words in en and ms. The flag is only for the moderator to look at: it changes nothing.
 */
export type FlaggedSession = {
  session: string;
  first_at: string;
  last_at: string;
  events: number;
  score: number;
  reason: Record<string, string>;
};
