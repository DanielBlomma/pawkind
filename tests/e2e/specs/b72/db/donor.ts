import { expect, type APIRequestContext, type Page } from "@playwright/test";

import { donate } from "../../b53t/db/discover";
import { raised } from "./api";
import { visits } from "./visits";

/** A normal donor in the app: a campaign card, Donate, RM 20 and Share. Gives the session id of the tab. */
export async function donor(page: Page) {
  await page.goto("/en");
  await page.locator("#campaigns .browse-card").filter({ hasText: "Milo" }).getByRole("link").click();
  await donate(page, "milo-vaccines", "Milo", "RM 20");
  await page.getByRole("main").getByRole("button", { name: /^(Share|Copy link)$/ }).click();
  const session = (await page.evaluate(() => sessionStorage.getItem("pawkind-visit"))) ?? "";
  await expect.poll(() => visits(session).rows.length).toBe(4);
  return session;
}

/** A donation of RM 20 to Milo in the app. The raised amount of the API grows by 20. Gives the receipt reference. */
export async function donateToMilo(page: Page, request: APIRequestContext) {
  const before = await raised(request, "milo-vaccines");
  await donate(page, "milo-vaccines", "Milo", "RM 20");
  expect(await raised(request, "milo-vaccines")).toBe(before + 20);
  return new URL(page.url()).searchParams.get("ref") ?? "";
}
