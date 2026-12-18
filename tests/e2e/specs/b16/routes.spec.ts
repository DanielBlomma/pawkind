import { readdirSync } from "node:fs";
import { join, sep } from "node:path";

import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { prototypePages } from "./prototypePages";

const appDir = join(import.meta.dirname, "../../../../apps/web/app/[locale]");

/** The route of each page.tsx under app/[locale], for example /campaigns/[id]/donate. */
function routes() {
  const files = readdirSync(appDir, { recursive: true, encoding: "utf8" });
  return files
    .filter((file) => file === "page.tsx" || file.endsWith(`${sep}page.tsx`))
    .map((file) => `/${file.split(sep).slice(0, -1).join("/")}`.replace(/\/$/, ""));
}

/** True when a path of the list matches the route. A dynamic segment such as [id] matches one segment. */
function listed(route: string) {
  const escaped = route.replace(/[.*+?^${}()|\\]/g, "\\$&");
  const pattern = new RegExp(`^${escaped.replace(/\[[^\]/]+\]/g, "[^/]+")}$`);
  return prototypePages.some((path) => pattern.test(path.split("?")[0]));
}

test("each page route of the app is in the list of prototype pages", () => {
  const found = routes();
  expect(found.length).toBeGreaterThan(10);
  expect(found.filter((route) => !listed(route)), "page routes that are not in prototypePages.ts").toEqual([]);
});
