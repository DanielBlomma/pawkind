import { sql } from "../b28/db";

// Only the shelters that the e2e specs make: their members have this email (newShelter of specs/b62/signup.ts).
const testShelter = "EXISTS (SELECT 1 FROM members m WHERE m.shelter_id = c.shelter_id AND m.email LIKE 'e2e-%@example.org')";

/**
 * B-66: the campaigns that the e2e shelters made and the moderator approved leave Discover (status rejected). The
 * donations specs count only the seed campaigns on Discover. Other shelters and campaigns do not change.
 */
export const hideApprovedCampaigns = () =>
  sql(`UPDATE campaigns c SET status = 'rejected' WHERE c.status = 'published' AND ${testShelter}`);
