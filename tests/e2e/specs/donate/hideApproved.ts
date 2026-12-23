import { sql } from "../b28/db";

// A campaign of the editor (it has a locale; a seed campaign has none; the base before B-66 has no locale column) of
// a shelter with an e2e member (the email of newShelter in specs/b62/signup.ts and of makeMember).
const testCampaign =
  "to_jsonb(c) ->> 'locale' IS NOT NULL AND EXISTS (SELECT 1 FROM members m WHERE m.shelter_id = c.shelter_id AND m.email LIKE 'e2e-%@example.org')";

/**
 * B-66: the editor campaigns of the e2e shelters that the moderator approved leave Discover (status rejected). The
 * donations specs count only the seed campaigns on Discover. Other shelters and campaigns do not change.
 */
export const hideApprovedCampaigns = () =>
  sql(`UPDATE campaigns c SET status = 'rejected' WHERE c.status = 'published' AND ${testCampaign}`);
