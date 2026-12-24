import { sql } from "../b28/db";

// A campaign of the editor (it has a locale; a seed campaign has none; the base before B-66 has no locale column) that
// an e2e member created (the email of newShelter in specs/b62/signup.ts and of makeMember), by its campaign.create event.
const created = `SELECT 1 FROM audit_events e JOIN campaign_revisions r ON r.id = e.target_id JOIN members m ON m.id = e.actor_member_id
  WHERE e.action = 'campaign.create' AND r.campaign_id = c.id AND m.email LIKE 'e2e-%@example.org'`;
const testCampaign = `to_jsonb(c) ->> 'locale' IS NOT NULL AND EXISTS (${created})`;

/**
 * B-66: the editor campaigns of e2e members that are public or in review get the status rejected. The donations
 * specs count only the seed campaigns on Discover, and the axe check of the review queue must end in time. Other
 * campaigns do not change. Call it only when no chromium test runs.
 */
export const hideApprovedCampaigns = () =>
  sql(`UPDATE campaigns c SET status = 'rejected' WHERE c.status IN ('published', 'in_review') AND ${testCampaign}`);
