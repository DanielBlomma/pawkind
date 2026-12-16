import { createNavigation } from "next-intl/navigation";

import { routing } from "./routing";

/** Links, the router, redirect and the path without the locale prefix, for example "/help" on /ms/help. */
export const { Link, getPathname, redirect, usePathname, useRouter } = createNavigation(routing);
