"use client";

import { useEffect, useLayoutEffect } from "react";

import { usePathname } from "../../i18n/navigation";
import { pageStart } from "./pageStart";
import { opening } from "./ShellLink";

/**
 * When the page of a shell link shows, it starts at the top, with the focus on the main landmark. The next path change uses the request, and Back or
 * Forward clears it, so the browser keeps the scroll position of that page.
 */
export function ScrollTop() {
  const pathname = usePathname();
  useEffect(() => {
    const clear = () => {
      opening.path = null;
    };
    window.addEventListener("popstate", clear);
    return () => window.removeEventListener("popstate", clear);
  }, []);
  useLayoutEffect(() => {
    const path = opening.path;
    opening.path = null;
    if (path === pathname) pageStart();
  }, [pathname]);
  return null;
}
