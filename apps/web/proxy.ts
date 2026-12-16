import createMiddleware from "next-intl/middleware";

import { routing } from "./i18n/routing";

export default createMiddleware(routing);

export const config = {
  matcher: [
    // All paths except the API, the Next.js files and paths with a dot (files such as favicon.ico).
    "/((?!api|_next|_vercel|.*\\..*).*)",
    // The campaign routes also with a dot, for example a link copied with the full stop of a sentence.
    // Without the proxy, the not-found page gets no locale and shows English text on /ms.
    // Next.js needs a literal here, so tests/proxy.test.ts checks the locales against routing.locales.
    "/(en|ms)/campaigns/:path*",
  ],
};
