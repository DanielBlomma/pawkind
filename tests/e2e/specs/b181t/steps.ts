import type { Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";

/** The card of the demo campaign Luna on the demo shelter dashboard. */
export const lunaCard = (page: Page) => page.getByRole("main").getByRole("listitem").filter({ hasText: "Luna" });

export const resetButton = (page: Page, locale: Loc) =>
  page.getByRole("main").getByRole("button", { name: texts[locale].Shelter.reset });

/** The body of each request of the page, so that a test can prove that no demo text leaves the browser. */
export function recordBodies(page: Page) {
  const bodies: string[] = [];
  page.on("request", (request) => bodies.push(`${request.url()} ${request.postData() ?? ""}`));
  return bodies;
}

/** The demo moderator queue comes in plan-b181 T2: until then the test writes the decision of the moderator. */
export async function rejectAll(page: Page, reason: string) {
  await page.evaluate((text) => {
    const data = JSON.parse(localStorage.getItem("pawkind-demo") ?? "{}");
    for (const item of data.campaigns) Object.assign(item, { status: "rejected", reason: text, reasonLocale: "en" });
    localStorage.setItem("pawkind-demo", JSON.stringify(data));
  }, reason);
  await page.reload();
}
