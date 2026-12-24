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
 * The rewrites to the 404 page (next.config.ts). afterFiles: an unknown campaign id, also for /donate and the other
 * steps, a shelter with no public page (B-75), and a first segment that is not a locale (for example /unknown.txt).
 * Without them, the locale layout throws notFound() and the server HTML has no lang and no text. A path below /api
 * is not in afterFiles, because Next.js matches the dynamic route handlers (app/api/shelters) after afterFiles. An
 * unknown path below /api goes to the 404 page in fallback, after all routes. The bare /api is in afterFiles, because
 * the dynamic page app/[locale] matches it (locale "api") before fallback.
 */
export const notFoundRewrites = {
  afterFiles: [
    marked("campaigns", campaignNotFoundHeader),
    marked("shelter", shelterNotFoundHeader),
    { source: `/:locale((?!(?:${locales}|api)(?:/|$))[^/]+)/:path*`, destination: "/_not-found" },
    { source: "/api", destination: "/_not-found" },
  ],
  fallback: [{ source: "/api/:path*", destination: "/_not-found" }],
};
