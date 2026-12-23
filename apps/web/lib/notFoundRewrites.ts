import { routing } from "../i18n/routing";
import { campaignNotFoundHeader, shelterNotFoundHeader } from "./not-found";

const locales = routing.locales.join("|");

/** A rewrite to the 404 page for a path of this locale page when the proxy set the header (lib/notFoundMarks.ts). */
const marked = (page: string, key: string) => ({
  source: `/:locale(${locales})/${page}/:path*`,
  has: [{ type: "header" as const, key, value: "1" }],
  destination: "/_not-found",
});

/**
 * The rewrites to the 404 page (next.config.ts, afterFiles: files of the app come first). An unknown campaign id goes
 * there, also for /donate and the other steps, and a shelter with no public page (B-75). A first segment that is not
 * a locale and that the proxy does not redirect (for example /unknown.txt) also goes there. Without this, the locale
 * layout throws notFound() and the server HTML has no lang and no text.
 */
export const notFoundRewrites = [
  marked("campaigns", campaignNotFoundHeader),
  marked("shelter", shelterNotFoundHeader),
  { source: `/:locale((?!(?:${locales})(?:/|$))[^/]+)/:path*`, destination: "/_not-found" },
];
