"use client";

import { useLayoutEffect } from "react";

import { usePathname } from "../../i18n/navigation";
import { opening } from "./ShellLink";

/** When the page of a shell link shows, it starts at the top. Other navigations keep the scroll of Next.js. */
export function ScrollTop() {
  const pathname = usePathname();
  useLayoutEffect(() => {
    if (opening.path !== pathname) return;
    opening.path = null;
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  return null;
}
