import { randomUUID } from "node:crypto";

import { dropTrigger, failInserts } from "../../b22t/trigger";

/** The database refuses each new revision of this campaign, so the API gives an error (500). Gives the function that ends it. */
export function failSaves(id: string) {
  const name = `b180t_${randomUUID().replaceAll("-", "")}`;
  failInserts(name, "campaign_revisions", `NEW.campaign_id = (SELECT id FROM campaigns WHERE slug = '${id}')`);
  return () => dropTrigger(name, "campaign_revisions");
}
