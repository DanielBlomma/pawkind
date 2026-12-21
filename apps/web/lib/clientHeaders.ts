import { headers } from "next/headers";

/** The X-Forwarded-For header of the browser request, or null outside a request (for example in a unit test). */
async function forwardedFor(): Promise<string | null> {
  try {
    return (await headers()).get("x-forwarded-for");
  } catch {
    return null;
  }
}

/**
 * The headers that tell the API the address of the browser, for its rate limits (B-33, docs/abuse-controls.md).
 * The API accepts the address only with the shared value WEB_SERVER_PROOF. The address is the last
 * X-Forwarded-For entry: Cloud Run adds it, and next start sets the header when it is missing.
 * Without the value or an address, the result is empty.
 */
export async function clientHeaders(): Promise<Record<string, string>> {
  const proof = process.env.WEB_SERVER_PROOF;
  const address = (await forwardedFor())?.split(",").at(-1)?.trim();
  return proof && address ? { "X-Client-Address": address, "X-Web-Server-Proof": proof } : {};
}
