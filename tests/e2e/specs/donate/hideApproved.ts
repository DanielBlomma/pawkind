import { sql } from "../b28/db";

/**
 * B-66: the campaigns that the e2e specs approved leave Discover (status rejected). The donations specs count only the
 * seed campaigns on Discover. A seed campaign has no locale; a campaign of the editor has one.
 */
export const hideApprovedCampaigns = () =>
  sql("UPDATE campaigns SET status = 'rejected' WHERE status = 'published' AND locale IS NOT NULL");
