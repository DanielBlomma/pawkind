import type { Page, Route } from "@playwright/test";

import type { Loc } from "../b19/login";
import { milo } from "./kit";

export const campaignUrl = `**/api/campaigns/${milo}`;
export const photoUrl = "**/demo/cat.svg";
type Change = { name?: Record<Loc, string>; raised?: number; target?: number };

/** The public data of the seed campaign gets other values on its way to the browser. All else is the real answer. */
export const change = (page: Page, values: Change) =>
  page.route(campaignUrl, async (route) => {
    const json = await (await route.fetch()).json();
    await route.fulfill({ json: { ...json, campaign: { ...json.campaign, ...values } } });
  });

/** Holds the requests of the address until release(). */
export async function hold(page: Page, url: string) {
  let release = () => {};
  const held = new Promise<void>((done) => (release = done));
  await page.route(url, (route) => held.then(() => route.fallback()));
  return release;
}

/** The answers that must give no file: [what, address, answer]. */
export const faults: [string, string, (route: Route) => unknown][] = [
  ["the API gives 502", campaignUrl, (route) => route.fulfill({ status: 502, json: { detail: "The API does not answer" } })],
  ["the network fails", campaignUrl, (route) => route.abort()],
  ["the campaign is not public now", campaignUrl, (route) => route.fulfill({ status: 404, json: { detail: "Not found" } })],
  ["the answer has no campaign", campaignUrl, (route) => route.fulfill({ json: {} })],
  ["the photo gives 404", photoUrl, (route) => route.fulfill({ status: 404 })],
  ["the photo does not load", photoUrl, (route) => route.abort()],
  ["the photo is not an image", photoUrl, (route) => route.fulfill({ contentType: "image/png", body: "<html>" })],
];
