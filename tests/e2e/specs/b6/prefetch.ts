import type { Request } from "@playwright/test";

/**
 * The Next.js prefetch of the footer Help link: a same-origin GET of /en/help with only the _rsc parameter and the two
 * prefetch headers. It starts when the link comes into view, and it holds no setting (B-78 T6: the settings card
 * makes the page longer, so the checks scroll the footer into view). Synchronous, so the listener records each other
 * request at once.
 */
export function helpPrefetch(request: Request, origin: string) {
  const url = new URL(request.url());
  const headers = request.headers();
  const only = [...url.searchParams.keys()].join() === "_rsc";
  const same = url.origin === origin;
  return request.method() === "GET" && same && url.pathname === "/en/help" && only && headers.rsc === "1" && headers["next-router-prefetch"] === "1";
}
