import { randomUUID } from "node:crypto";

import { sql } from "../../b28/db";
import { dropTrigger, failInserts } from "../../b22t/trigger";

const table = "campaign_revisions";
const newName = () => `b180t_${randomUUID().replaceAll("-", "")}`;
const isOf = (id: string) => `NEW.campaign_id = (SELECT id FROM campaigns WHERE slug = '${id}')`;

/** The database refuses each new revision of this campaign, so the API gives an error (500). Gives the function that ends it. */
export function failSaves(id: string) {
  const name = newName();
  failInserts(name, table, isOf(id));
  return () => dropTrigger(name, table);
}

/** The database keeps each new revision of this campaign only after this number of seconds. */
export function slowSaves(id: string, seconds: number) {
  const name = newName();
  sql(`CREATE FUNCTION ${name}() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN IF ${isOf(id)} THEN PERFORM pg_sleep(${seconds}); END IF; RETURN NEW; END $$`);
  sql(`CREATE TRIGGER ${name} BEFORE INSERT ON ${table} FOR EACH ROW EXECUTE FUNCTION ${name}()`);
  return () => dropTrigger(name, table);
}
