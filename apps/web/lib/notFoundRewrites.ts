import { routing } from "../i18n/routing";
import { campaignNotFoundHeader } from "./not-found";

const locales = routing.locales.join("|");

/**
 * The rewrites to the 404 page (next.config.ts). afterFiles: an unknown campaign id (the proxy sets the header), also
 * for /donate and the other steps, and a first segment that is not a locale and that the proxy does not redirect (for
 * example /unknown.txt). Without them, the locale layout throws notFound() and the server HTML has no lang and no
 * text. /api is not in afterFiles, because Next.js matches the dynamic route handlers (app/api) after afterFiles. An
 * unknown /api path goes to the 404 page in fallback, after all routes.
 */
export const notFoundRewrites = {
  afterFiles: [
    {
      source: `/:locale(${locales})/campaigns/:path*`,
      has: [{ type: "header" as const, key: campaignNotFoundHeader, value: "1" }],
      destination: "/_not-found",
    },
    { source: `/:locale((?!(?:${locales}|api)(?:/|$))[^/]+)/:path*`, destination: "/_not-found" },
  ],
  fallback: [{ source: "/api/:path*", destination: "/_not-found" }],
};
