import { routing } from "../i18n/routing";
import { campaignNotFoundHeader, shelterNotFoundHeader } from "./not-found";

const locales = routing.locales.join("|");

/** The paths of the route handlers in app/api, after "/api/". Add a new handler here. */
const apiHandlers = [
  "events$",
  "campaigns/[^/]+$",
  "campaigns/[^/]+/photos/[^/]+$",
  "moderation/campaigns/[^/]+/evidence$",
  "shelter-pages/[^/]+/photos/[^/]+$",
  "shelters/[^/]+/place$",
  "shelters/[^/]+/page(?:/|$)",
  "shelters/[^/]+/campaigns/[^/]+/photos(?:/[^/]+)?$",
  "shelters/[^/]+/campaigns/[^/]+/evidence(?:/status)?$",
].join("|");

/** A rewrite to the 404 page for a path of this locale page when the proxy set the header (lib/notFoundMarks.ts). */
const marked = (page: string, key: string) => ({
  source: `/:locale(${locales})/${page}/:path*`,
  has: [{ type: "header" as const, key, value: "1" }],
  destination: "/_not-found",
});

/**
 * The rewrites to the 404 page (next.config.ts), in afterFiles: an unknown campaign id (also /donate and the other
 * steps), a shelter with no public page (B-75), a first segment that is not a locale (for example /unknown.txt), the
 * bare /api and each /api path with no route handler. Without them, the locale layout throws notFound() and the HTML
 * has no lang. Next.js matches app/[locale] after afterFiles, so /api and /api/help never get the locale "api".
 */
export const notFoundRewrites = {
  afterFiles: [
    marked("campaigns", campaignNotFoundHeader),
    marked("shelter", shelterNotFoundHeader),
    { source: `/:locale((?!(?:${locales}|api)(?:/|$))[^/]+)/:path*`, destination: "/_not-found" },
    { source: "/api", destination: "/_not-found" },
    { source: `/api/:path((?!(?:${apiHandlers})).+)`, destination: "/_not-found" },
  ],
};
