import createMiddleware from "next-intl/middleware";

import { routing } from "./i18n/routing";

export default createMiddleware(routing);

export const config = {
  // All paths except the API, the Next.js files and paths with a dot (files such as favicon.ico).
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
