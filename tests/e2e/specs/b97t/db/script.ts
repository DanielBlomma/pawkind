import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";

import { expect, request as requests } from "@playwright/test";

import { api } from "../../b26/db/campaigns";
import { slugs } from "../../b72/db/bot";
import { longestGap, span, storedEvents } from "./stored";

export const CURL = "curl/8.11.0";
const N = 30;

/** 30 clicks in sequence to POST /events of the API, on 4 public campaigns. Gives the time of all requests in seconds. */
async function send(userAgent: string, session: string) {
  const context = await requests.newContext({ userAgent, extraHTTPHeaders: { "X-Visit-Session": session } });
  const four = (await slugs(context)).slice(0, 4);
  const start = performance.now();
  for (let i = 0; i < N; i++) {
    const answer = await context.post(`${api}/events`, { data: { kind: "click", campaign_id: four[i % 4] } });
    expect(answer.status()).toBe(204);
  }
  const sent = (performance.now() - start) / 1000;
  await context.dispose();
  return sent;
}

/**
 * A script at full speed: 30 stored events in less than 1 second. A slow computer gets a new id, at most 5
 * times. A pause of 0.25 s or more also gets one: near 0.3 s, notebook 05 gives no flag on 4 campaigns (accepted limit).
 */
export async function fastScript(userAgent: string, sessions: string[]) {
  const tried: string[] = [];
  for (let attempt = 0; attempt < 5; attempt++) {
    const session = randomUUID();
    sessions.push(session);
    const sent = await send(userAgent, session);
    const rows = await storedEvents(session, N);
    if (rows.length !== N) {
      tried.push(`stored ${rows.length}`);
      continue;
    }
    const times = `sent ${sent.toFixed(3)} s, stored in ${span(rows).toFixed(3)} s, pause ${longestGap(rows).toFixed(3)} s`;
    tried.push(times);
    if (sent < 1 && span(rows) < 1 && longestGap(rows) < 0.25) return { session, rows, times };
  }
  throw new Error(`No 30 stored events in less than 1 second: ${tried.join("; ")}`);
}
