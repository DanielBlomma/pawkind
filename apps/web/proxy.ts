import createMiddleware from "next-intl/middleware";
import { NextRequest } from "next/server";

import { routing } from "./i18n/routing";
import { decodablePath } from "./lib/decodablePath";
import { isKnownCampaignPath } from "./lib/knownCampaign";
import { campaignNotFoundHeader } from "./lib/not-found";

const handleI18nRouting = createMiddleware(routing);

export default async function proxy(request: NextRequest) {
  // Only the proxy sets the header, so a header from the browser does not count.
  const headers = new Headers(request.headers);
  headers.delete(campaignNotFoundHeader);
  // A server action (for example a report, B-26) gets its own answer: the API refuses a campaign that is not published.
  // The not-found page would give the action call a 404 in place of its result.
  const action = request.method === "POST" && request.headers.has("next-action");
  if (!action && !(await isKnownCampaignPath(request.nextUrl.pathname))) headers.set(campaignNotFoundHeader, "1");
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
