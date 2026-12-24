import { sql } from "../../b28/db";

/**
 * Deletes the shelter of this member email with all its rows, so that the next tests see the same public shelters.
 * The email is a random address of the test (newShelter), never a value from the app.
 */
export function dropShelter(email: string) {
  if (!/^e2e-[0-9a-f-]+@example\.org$/.test(email)) throw new Error(`Not a test email: ${email}`);
  const rows = (table: string) => `DELETE FROM ${table} WHERE shelter_id = s;`;
  const tables = ["model_results", "media_assets", "campaign_reports", "campaign_revisions", "donation_simulations"];
  const more = ["evidence", "progress_updates", "workflow_runs", "campaigns", "animals", "team_members"];
  sql(`DO $$ DECLARE s uuid; BEGIN
    SELECT shelter_id INTO s FROM members WHERE email = '${email}';
    IF s IS NULL THEN RETURN; END IF;
    DELETE FROM decision_reasons WHERE audit_event_id IN (SELECT id FROM audit_events WHERE shelter_id = s
      OR actor_member_id IN (SELECT id FROM members WHERE shelter_id = s));
    DELETE FROM audit_events WHERE shelter_id = s OR actor_member_id IN (SELECT id FROM members WHERE shelter_id = s);
    ${[...tables, ...more].map(rows).join("\n    ")}
    DELETE FROM members WHERE shelter_id = s;
    DELETE FROM shelters WHERE id = s;
  END $$`);
}
