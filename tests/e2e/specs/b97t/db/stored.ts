import { sql } from "../../b28/db";

export type Stored = { kind: string; campaign: string; agent: string; at: number };

const query = `SELECT kind, campaign, ua_class, CAST(extract(epoch FROM created_at) AS float8)
  FROM visit_events WHERE session_id = CAST(:s AS uuid) ORDER BY created_at`;

/** The stored events of the session, oldest first. at: seconds since 1970. */
const read = (s: string) => sql(query, { s }).map(([kind, campaign, agent, at]) => ({ kind, campaign, agent, at }) as Stored);

/**
 * The API answers 204 before it writes the event, so this waits until n events are stored. The API drops an event when
 * its slots are busy (record.py): after 5 seconds this gives the events that are there.
 */
export async function storedEvents(session: string, n: number): Promise<Stored[]> {
  const end = Date.now() + 5000;
  let rows = read(session);
  while (rows.length < n && Date.now() < end) {
    await new Promise((done) => setTimeout(done, 200));
    rows = read(session);
  }
  return rows;
}

/** The time in seconds from the first to the last stored event. */
export const span = (rows: Stored[]) => rows[rows.length - 1].at - rows[0].at;

/** The longest time in seconds between two stored events. */
export const longestGap = (rows: Stored[]) => Math.max(...rows.slice(1).map((row, i) => row.at - rows[i].at));
