"use client";

import { getPathname, usePathname } from "../../i18n/navigation";

/**
 * The address of the current page in another language, with the query (for example the amount of a donation).
 * Only the URL path sets the language, never the region of the user. The language links are plain links, so the
 * browser loads a new page: a client-side change of the locale makes React render <html> again without the data
 * attributes of the accessibility settings.
 */
export function useLanguageHref() {
  const pathname = usePathname();
  return (locale: string, query: string) => getPathname({ href: pathname, locale }) + query;
}
