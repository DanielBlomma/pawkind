import { sql } from "../b28/db";

/** The API has no file of the campaign, as for a campaign from before B-156. */
export const dropFile = (id: string) =>
  sql("UPDATE evidence e SET storage_key = NULL FROM campaigns c WHERE e.campaign_id = c.id AND c.slug = :id", { id });
