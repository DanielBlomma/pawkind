import { createNavigation } from "next-intl/navigation";

import { routing } from "./routing";

/** Links and the path without the locale prefix, for example "/help" on /ms/help. */
export const { Link, getPathname, usePathname } = createNavigation(routing);
