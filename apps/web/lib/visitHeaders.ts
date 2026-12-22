import { headers } from "next/headers";

import { uuidPattern } from "./donationSteps";

/**
 * The headers that give the API the anonymous visit of the browser (docs/event-log.md): the tab id, the IP address and
 * the user agent. The API keeps only a salted hash of the IP address and the class of the user agent. A session that
 * is not a uuid gives no headers, so the API records no event.
 */
export function forwardVisit(session: unknown, incoming: Headers): Record<string, string> {
  if (typeof session !== "string" || !uuidPattern.test(session)) return {};
  const ip = incoming.get("x-forwarded-for")?.split(",")[0].trim();
  return {
    "X-Visit-Session": session,
    ...(ip ? { "X-Visit-IP": ip } : {}),
    "User-Agent": incoming.get("user-agent") ?? "",
  };
}

/** forwardVisit with the headers of the current request. An error gives no headers: an event never stops a donation. */
export async function visitHeaders(session: unknown): Promise<Record<string, string>> {
  try {
    return forwardVisit(session, await headers());
  } catch {
    return {};
  }
}
