import createMiddleware from "next-intl/middleware";
import { NextRequest } from "next/server";

import { routing } from "./i18n/routing";
import { findCampaignView } from "./lib/campaigns";
import { campaignNotFoundHeader } from "./lib/not-found";

const handleI18nRouting = createMiddleware(routing);

// The campaign id of a path such as /ms/campaigns/{id} or /ms/campaigns/{id}/donate.
const campaignPath = new RegExp(
  `^/(?:${routing.locales.join("|")})/campaigns/([^/]+)`,
);

/** True when the encoded id of the path is a demo campaign. A bad encoding is an unknown id. */
function isKnownCampaign(encodedId: string) {
  try {
    return findCampaignView(decodeURIComponent(encodedId)) !== undefined;
  } catch {
    return false;
  }
}

/**
 * The path with each segment that does not decode (for example %ZZ) encoded again. next-intl cannot decode such a
 * path and then drops our request headers, so the campaign header and the locale get lost and Next.js gives a 500.
 */
function decodablePath(pathname: string) {
  return pathname
    .split("/")
    .map((segment) => {
      try {
        decodeURIComponent(segment);
        return segment;
      } catch {
        return encodeURIComponent(segment);
      }
    })
    .join("/");
}

export default function proxy(request: NextRequest) {
  // Only the proxy sets the header, so a header from the browser does not count.
  const headers = new Headers(request.headers);
  headers.delete(campaignNotFoundHeader);
  const id = campaignPath.exec(request.nextUrl.pathname)?.[1];
  if (id !== undefined && !isKnownCampaign(id))
    headers.set(campaignNotFoundHeader, "1");
  const url = request.nextUrl.clone();
  url.pathname = decodablePath(url.pathname);
  const input = url.pathname === request.nextUrl.pathname ? request : url;
  return handleI18nRouting(new NextRequest(input, { headers }));
}

export const config = {
  matcher: [
    // All paths except the API, the Next.js files and paths with a dot (files such as favicon.ico).
    "/((?!api|_next|_vercel|.*\\..*).*)",
    // All locale paths also with a dot, for example /ms/a.b or a campaign link copied with the full stop of a sentence.
    // Without the proxy, the page gets no locale: the 404 page shows English text on /ms, and the language links
    // add a second locale segment (/en/ms/a.b).
    // Next.js needs a literal here, so tests/proxy.test.ts checks the locales against routing.locales.
    "/(en|ms)/:path*",
  ],
};
